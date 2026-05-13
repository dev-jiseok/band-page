module.exports = {
  apps: [
    {
      name: "band-vote",
      script: "node_modules/.bin/next",
      args: "start -p 3000",
      cwd: "/home/ubuntu/band-page",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
