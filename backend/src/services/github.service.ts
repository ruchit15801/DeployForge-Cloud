import axios from 'axios';

export class GitHubService {
  private baseUrl = 'https://api.github.com';

  async getAccessToken(code: string, clientId: string, clientSecret: string): Promise<string> {
    const response = await axios.post(
      'https://github.com/login/oauth/access_token',
      {
        client_id: clientId,
        client_secret: clientSecret,
        code,
      },
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );

    return response.data.access_token;
  }

  async getUser(accessToken: string): Promise<any> {
    const response = await axios.get(`${this.baseUrl}/user`, {
      headers: {
        Authorization: `token ${accessToken}`,
      },
    });

    return response.data;
  }

  async getRepositories(accessToken: string): Promise<any[]> {
    const response = await axios.get(`${this.baseUrl}/user/repos`, {
      headers: {
        Authorization: `token ${accessToken}`,
      },
      params: {
        per_page: 100,
        sort: 'updated',
      },
    });

    return response.data;
  }

  async getRepository(accessToken: string, owner: string, repo: string): Promise<any> {
    const response = await axios.get(`${this.baseUrl}/repos/${owner}/${repo}`, {
      headers: {
        Authorization: `token ${accessToken}`,
      },
    });

    return response.data;
  }

  async getBranches(accessToken: string, owner: string, repo: string): Promise<any[]> {
    const response = await axios.get(`${this.baseUrl}/repos/${owner}/${repo}/branches`, {
      headers: {
        Authorization: `token ${accessToken}`,
      },
    });

    return response.data;
  }

  async getCommit(accessToken: string, owner: string, repo: string, sha: string): Promise<any> {
    const response = await axios.get(`${this.baseUrl}/repos/${owner}/${repo}/commits/${sha}`, {
      headers: {
        Authorization: `token ${accessToken}`,
      },
    });

    return response.data;
  }

  async createWebhook(
    accessToken: string,
    owner: string,
    repo: string,
    webhookUrl: string
  ): Promise<any> {
    const response = await axios.post(
      `${this.baseUrl}/repos/${owner}/${repo}/hooks`,
      {
        name: 'web',
        active: true,
        events: ['push'],
        config: {
          url: webhookUrl,
          content_type: 'json',
          insecure_ssl: '0',
        },
      },
      {
        headers: {
          Authorization: `token ${accessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
      }
    );

    return response.data;
  }
}

export const githubService = new GitHubService();
