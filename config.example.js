/**
 * Pouchen Myanmar Adidas — Internal System Gallery
 * Configuration template for webhook delivery and contacts.
 */
window.POUCHEN_CONFIG = {
  // Microsoft Teams / Power Automate Incoming Webhook URL
  teamsWebhookUrl: '',

  // Optional: Telegram Bot API delivery
  telegram: {
    botToken: '',
    chatId: ''
  },

  // Optional: Default GitLab repository target (PAT is entered at Admin login Ctrl+Alt+T and kept in memory only)
  gitlab: {
    url: 'https://pcggit.pouchen.com',
    projectId: 'pmait/link_portal',
    branch: 'main'
  },

  // Optional: GitHub Pages feedback relay URL (used by internal GitLab Pages when client has internet)
  githubRelayUrl: 'https://vibecode-ting.github.io/pma_link_portal/relay.html',

  // Fallback contact email when webhooks are unconfigured or fail
  contactEmail: 'mpc.erp@pouchen.com.mm'
};
