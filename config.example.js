/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Configuration template for webhook delivery and contacts.
 */
window.POUCHEN_CONFIG = {
  // Microsoft Teams / Power Automate Incoming Webhook URL
  teamsWebhookUrl: 'https://default9417e3e0b05943b8938901df136425.6e.environment.api.powerplatform.com:443/powerautomate/automations/direct/cu/11/workflows/619045db728b4571bd5f01843af356f7/triggers/manual/paths/invoke?api-version=1&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=SbOATT_cfAplMfuWaZbGBKJskFEzuXz56XQqIuX_5d8',

  // Optional: Telegram Bot API delivery
  telegram: {
    botToken: '',
    chatId: ''
  },

  // Optional: Default GitLab project push profile (injected via CI/CD variables or local config.js)
  gitlab: {
    url: 'https://pcggit.pouchen.com',
    projectId: 'pmait/link_portal',
    token: '',
    branch: 'main'
  },

  // Optional: GitHub Pages feedback relay URL (used by internal GitLab Pages when client has internet)
  githubRelayUrl: 'https://YOUR_GITHUB_USERNAME.github.io/link_portal/relay.html',

  // Fallback contact email when webhooks are unconfigured or fail
  contactEmail: 'mpc.erp@pouchen.com.mm'
};
