import Docker from 'dockerode';

export const docker = new Docker({
  socketPath: process.env.DOCKER_SOCKET_PATH || '/var/run/docker.sock',
});

export const checkDockerConnection = async (): Promise<boolean> => {
  try {
    await docker.ping();
    console.log('Docker connected successfully');
    return true;
  } catch (error) {
    console.error('Docker connection error:', error);
    return false;
  }
};
