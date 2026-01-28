/**
 * PM2 Ecosystem Configuration for Robbie Voice
 *
 * Usage:
 *   pm2 start ecosystem.config.cjs
 *   pm2 logs robbie-voice
 *   pm2 restart robbie-voice
 *   pm2 stop robbie-voice
 *
 * To enable auto-start on reboot:
 *   pm2 startup
 *   pm2 save
 */

module.exports = {
  apps: [
    {
      name: 'robbie-voice',
      script: 'vapi-webhook.js',
      cwd: '/home/ubuntu/robbie-workspace/robbie-voice',

      // Node.js options
      node_args: '--experimental-modules',
      interpreter: 'node',

      // Environment
      env: {
        NODE_ENV: 'production',
        PORT: 3457
      },

      // Restart policy
      autorestart: true,
      watch: false,
      max_restarts: 10,
      min_uptime: '10s',
      restart_delay: 1000,

      // Logging (PM2 logs, separate from app logs)
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: '/home/ubuntu/robbie-workspace/robbie-voice/logs/pm2-error.log',
      out_file: '/home/ubuntu/robbie-workspace/robbie-voice/logs/pm2-out.log',
      merge_logs: true,

      // Resource limits
      max_memory_restart: '500M',

      // Graceful shutdown
      kill_timeout: 5000,
      wait_ready: true,
      listen_timeout: 10000
    }
  ]
};
