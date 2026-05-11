module.exports = {
  apps: [{
    name: "assfront-next",
    script: "./start-with-sops.sh",
    cwd: __dirname,
    autorestart: true,
    max_restarts: 10,
    restart_delay: 5000,
  }],
};
