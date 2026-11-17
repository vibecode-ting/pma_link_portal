/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Configuration template for webhook delivery and contacts.
 * Copy this file to `config.js` to configure local secrets.
 * Note: Never commit `config.js` to git.
 */
window.POUCHEN_CONFIG = {
  // Microsoft Teams Incoming Webhook URL (supports cross-origin POST)
  teamsWebhookUrl: '',

  // Optional: Telegram Bot API delivery
  telegram: {
    botToken: '',
    chatId: ''
  },

  // Fallback contact email when webhooks are unconfigured or fail
  contactEmail: 'mpc.erp@pouchen.com.mm'
};
