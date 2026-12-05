'use strict';

function pushPendingToGitLab(cfg, pendingItem) {
  if (!cfg.gitlabToken) {
    return Promise.resolve({ pushed: false, reason: 'GITLAB_TOKEN not configured on backend' });
  }

  var files = Array.isArray(pendingItem.files) ? pendingItem.files.slice() : [];
  if (files.length === 0) {
    return Promise.resolve({ pushed: false, reason: 'No changed files in pending item' });
  }

  var baseUrl = cfg.gitlabUrl.replace(/\/+$/, '');
  var projectId = encodeURIComponent(cfg.gitlabProjectId || 'pmait/link_portal');
  var branch = cfg.gitlabBranch || 'main';
  var commitUrl = baseUrl + '/api/v4/projects/' + projectId + '/repository/commits';

  // Resolve create vs update safely for any action marked 'auto' (e.g. data/user.json)
  var prepPromises = files.map(function (f) {
    if (f.action && f.action !== 'auto') return Promise.resolve(f);
    var checkUrl = baseUrl + '/api/v4/projects/' + projectId +
      '/repository/files/' + encodeURIComponent(f.path) +
      '?ref=' + encodeURIComponent(branch);
    return fetch(checkUrl, {
      headers: { 'PRIVATE-TOKEN': cfg.gitlabToken }
    }).then(function (r) {
      return Object.assign({}, f, { action: r.ok ? 'update' : 'create' });
    }).catch(function () {
      return Object.assign({}, f, { action: 'update' });
    });
  });

  return Promise.all(prepPromises).then(function (resolvedFiles) {
    var actions = resolvedFiles.map(function (f) {
      var act = {
        action: f.action || 'update',
        file_path: f.path
      };
      if (act.action !== 'delete') {
        act.content = f.content;
        if (f.encoding) act.encoding = f.encoding;
      }
      return act;
    });

    var area = pendingItem.area || 'MM';
    var actor = pendingItem.actor || 'admin';
    var ip = pendingItem.clientIp || pendingItem.serverSeenIp || 'unknown';
    var payload = {
      branch: branch,
      commit_message: 'chore(catalog): auto-sync ' + area + ' IndexedDB changes via backend (' + actor + ' @ ' + ip + ')',
      actions: actions
    };

    return fetch(commitUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'PRIVATE-TOKEN': cfg.gitlabToken
      },
      body: JSON.stringify(payload)
    }).then(function (res) {
      if (res.ok || res.status === 200 || res.status === 201) {
        return res.json().then(function (json) {
          return { pushed: true, commitId: json.short_id || json.id || 'ok' };
        });
      }
      return res.text().then(function (txt) {
        return { pushed: false, reason: 'GitLab HTTP ' + res.status + ': ' + txt };
      });
    });
  }).catch(function (err) {
    return { pushed: false, reason: err.message };
  });
}

module.exports = {
  pushPendingToGitLab: pushPendingToGitLab
};
