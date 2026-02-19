import AWS from 'aws-sdk';
import Docker from 'dockerode';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class AWSService {
  private ec2: AWS.EC2;
  private ecr: AWS.ECR;
  private docker: Docker;

  constructor() {
    AWS.config.update({
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'us-east-1',
    });

    this.ec2 = new AWS.EC2();
    this.ecr = new AWS.ECR();
    this.docker = new Docker();
  }

  async createECRRepository(repositoryName: string): Promise<string> {
    try {
      const result = await this.ecr
        .createRepository({
          repositoryName,
          imageTagMutability: 'MUTABLE',
        })
        .promise();

      return result.repository?.repositoryUri || '';
    } catch (error: any) {
      if (error.code === 'RepositoryAlreadyExistsException') {
        const result = await this.ecr
          .describeRepositories({ repositoryNames: [repositoryName] })
          .promise();

        return result.repositories?.[0]?.repositoryUri || '';
      }
      throw error;
    }
  }

  async getECRAuthToken(): Promise<string> {
    const result = await this.ecr.getAuthorizationToken().promise();
    return result.authorizationData?.[0]?.authorizationToken || '';
  }

  async pushImageToECR(
    imageName: string,
    repositoryUri: string,
    tag: string
  ): Promise<void> {
    const authToken = await this.getECRAuthToken();
    const [username, password] = Buffer.from(authToken, 'base64')
      .toString()
      .split(':');

    const loginUrl = repositoryUri.split('/')[0];

    await execAsync(
      `echo "${password}" | docker login -u "${username}" --password-stdin ${loginUrl}`
    );

    const fullImageName = `${repositoryUri}:${tag}`;
    await execAsync(`docker tag ${imageName} ${fullImageName}`);
    await execAsync(`docker push ${fullImageName}`);
  }

  async createEC2Instance(
    instanceType: string = 't2.micro',
    keyName?: string
  ): Promise<string> {
    const params: AWS.EC2.RunInstancesRequest = {
      ImageId: process.env.AWS_AMI_ID || 'ami-0c55b159cbfafe1f0',
      MinCount: 1,
      MaxCount: 1,
      InstanceType: instanceType,
      SecurityGroupIds: [process.env.AWS_SECURITY_GROUP_ID || ''],
      KeyName: keyName,
      UserData: Buffer.from(this.getUserDataScript()).toString('base64'),
      TagSpecifications: [
        {
          ResourceType: 'instance',
          Tags: [
            {
              Key: 'Name',
              Value: 'DeployForge-Instance',
            },
          ],
        },
      ],
    };

    const result = await this.ec2.runInstances(params).promise();
    return result.Instances?.[0]?.InstanceId || '';
  }

  async getEC2InstancePublicIp(instanceId: string): Promise<string> {
    const result = await this.ec2
      .describeInstances({
        InstanceIds: [instanceId],
      })
      .promise();

    return result.Reservations?.[0]?.Instances?.[0]?.PublicIpAddress || '';
  }

  private getUserDataScript(): string {
    return `
#!/bin/bash
yum update -y
yum install -y docker git nginx certbot python3-certbot-nginx
systemctl start docker
systemctl enable docker
usermod -a -G docker ec2-user
systemctl start nginx
systemctl enable nginx
    `;
  }

  async deployToEC2(
    instanceId: string,
    imageUri: string,
    port: number = 3000
  ): Promise<void> {
    const publicIp = await this.getEC2InstancePublicIp(instanceId);

    const deployScript = `
      docker pull ${imageUri}
      docker stop deployforge-app || true
      docker rm deployforge-app || true
      docker run -d --name deployforge-app -p ${port}:${port} ${imageUri}
    `;

    await execAsync(
      `ssh -o StrictHostKeyChecking=no ec2-user@${publicIp} "${deployScript}"`
    );
  }

  async setupNginx(instanceId: string, domain: string, port: number = 3000): Promise<void> {
    const publicIp = await this.getEC2InstancePublicIp(instanceId);

    const nginxConfig = `
server {
    listen 80;
    server_name ${domain};

    location / {
        proxy_pass http://localhost:${port};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
    `;

    await execAsync(
      `ssh -o StrictHostKeyChecking=no ec2-user@${publicIp} "echo '${nginxConfig}' | sudo tee /etc/nginx/conf.d/${domain}.conf"`
    );

    await execAsync(
      `ssh -o StrictHostKeyChecking=no ec2-user@${publicIp} "sudo nginx -t && sudo systemctl reload nginx"`
    );
  }

  async setupSSL(instanceId: string, domain: string, email: string): Promise<void> {
    const publicIp = await this.getEC2InstancePublicIp(instanceId);

    await execAsync(
      `ssh -o StrictHostKeyChecking=no ec2-user@${publicIp} "sudo certbot --nginx -d ${domain} --non-interactive --agree-tos --email ${email}"`
    );
  }
}

export const awsService = new AWSService();
