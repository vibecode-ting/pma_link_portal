/**
 * Pouchen Link Portal - GitHub REST API client (vanilla, zero dependencies).
 * Locked to ONE repository: vibecode-ting/pma_link_portal (branch main).
 * Used by the Admin Portal for token verification, atomic multi-file commits and icon listing.
 * The Personal Access Token is only ever held in memory by admin.js - never persisted here.
 */
(function (root) {
  'use strict';

  var REPO = {
    url: 'https://github.com',
    apiBase: 'https://api.github.com',
    projectId: 'vibecode-ting/pma_link_portal',
    branch: 'main'
  };

  function headers(token, hasBody) {
    var h = {
      'Accept': 'application/vnd.github+json',
      'Authorization': 'Bearer ' + token,
      'X-GitHub-Api-Version': '2022-11-28'
    };
    if (hasBody) h['Content-Type'] = 'application/json';
    return h;
  }

  function repoApi() {
    return REPO.apiBase + '/repos/' + REPO.projectId;
  }

  function encodePath(p) {
    return String(p || '').split('/').map(encodeURIComponent).join('/');
  }

  function levelFromPermissions(p) {
    p = p || {};
    if (p.admin) return 50;
    if (p.maintain) return 40;
    if (p.push) return 30;
    if (p.triage) return 20;
    if (p.pull) return 10;
    return 0;
  }

  function roleName(level) {
    var n = Number(level) || 0;
    if (n >= 50) return 'Admin';
    if (n >= 40) return 'Maintain';
    if (n >= 30) return 'Write';
    if (n >= 20) return 'Triage';
    if (n >= 10) return 'Read';
    return 'No access';
  }

  function httpErr(res, what) {
    return res.text().then(function (txt) {
      var e = new Error('GitHub API ' + what + ' failed (HTTP ' + res.status + '): ' + String(txt || '').slice(0, 300));
      e.status = res.status;
      throw e;
    });
  }

  /**
   * Verifies a Personal Access Token against the locked repository.
   * Steps: auth -> repo (role) -> scope (real write probe) -> branch (main push allowed).
   * Resolves with a session descriptor; rejects with Error{stepKey}.
   */
  function verifyAccess(rawToken, onProgress, tr, nonce) {
    var notify = typeof onProgress === 'function' ? onProgress : function () {};
    var t = typeof tr === 'function' ? tr : function (k, d) { return d; };
    var token = String(rawToken || '').trim();

    function stepErr(stepKey, msg) {
      var e = new Error(msg);
      e.stepKey = stepKey;
      return e;
    }

    if (!token || token.length < 8) {
      return Promise.reject(stepErr('auth', t('admin.login.errTokenEmpty', 'Please enter a valid GitHub Personal Access Token.')));
    }

    var user = null;
    var repo = null;
    var level = 0;

    notify('auth', 'loading', t('admin.login.stepChecking', 'Checking...'));
    return fetch(REPO.apiBase + '/user', { headers: headers(token), cache: 'no-store' })
      .catch(function () {
        throw stepErr('auth', t('admin.login.errNetwork', 'Cannot reach GitHub at {url} - check your internet connection.').replace('{url}', REPO.apiBase));
      })
      .then(function (r) {
        if (r.status === 401) {
          throw stepErr('auth', t('admin.login.errInvalidToken', 'Authentication failed: invalid, expired, or revoked GitHub token.') + ' (HTTP 401)');
        }
        if (!r.ok) throw stepErr('auth', 'GitHub token check failed (HTTP ' + r.status + ').');
        return r.json();
      })
      .then(function (u) {
        if (!u || !u.login) throw stepErr('auth', t('admin.login.errInactiveUser', 'GitHub account could not be verified.'));
        user = u;
        notify('auth', 'pass', '@' + u.login + (u.name ? ' (' + u.name + ')' : ''));

        notify('repo', 'loading', REPO.projectId);
        return fetch(repoApi(), { headers: headers(token), cache: 'no-store' })
          .catch(function () {
            throw stepErr('repo', t('admin.login.errNetwork', 'Cannot reach GitHub at {url} - check your internet connection.').replace('{url}', REPO.apiBase));
          });
      })
      .then(function (r) {
        if (r.status === 404 || r.status === 403) {
          throw stepErr('repo', t('admin.login.errNoRepoAccess', 'Repository not found or this token has no access to it.') + ' (' + REPO.projectId + ', HTTP ' + r.status + ')');
        }
        if (!r.ok) throw stepErr('repo', 'Repository lookup failed (HTTP ' + r.status + ').');
        return r.json();
      })
      .then(function (rp) {
        repo = rp || {};
        level = levelFromPermissions(repo.permissions);
        if (level < 30) {
          throw stepErr('repo', t('admin.login.errNoPushRole', 'Push permission denied: Write (or higher) role is required on this repository.') + ' - Current role: ' + roleName(level));
        }
        var def = String(repo.default_branch || REPO.branch);
        notify('repo', 'pass', repo.full_name + ' | ' + roleName(level) + ' | ' + def);

        // Real write probe: creating an unreferenced blob needs Contents: write and changes nothing visible.
        notify('scope', 'loading', t('admin.login.stepChecking', 'Checking...'));
        return fetch(repoApi() + '/git/blobs', {
          method: 'POST',
          headers: headers(token, true),
          body: JSON.stringify({ content: 'pouchen-admin-write-probe', encoding: 'utf-8' }),
          cache: 'no-store'
        }).catch(function () {
          throw stepErr('scope', t('admin.login.errNetwork', 'Cannot reach GitHub at {url} - check your internet connection.').replace('{url}', REPO.apiBase));
        });
      })
      .then(function (r) {
        if (r.status === 401 || r.status === 403 || r.status === 404) {
          throw stepErr('scope', t('admin.login.errReadOnlyScope', 'Write permission denied: token needs "Contents: Read and write" (fine-grained) or "repo" scope (classic).') + ' (HTTP ' + r.status + ')');
        }
        if (!r.ok && r.status !== 201) throw stepErr('scope', 'Write check failed (HTTP ' + r.status + ').');
        var scopes = r.headers ? (r.headers.get('x-oauth-scopes') || '') : '';
        notify('scope', 'pass', scopes ? ('Scopes: ' + scopes) : 'Contents: write verified');

        var def = String(repo.default_branch || REPO.branch);
        notify('branch', 'loading', def);
        return fetch(repoApi() + '/branches/' + encodeURIComponent(def), { headers: headers(token), cache: 'no-store' })
          .catch(function () {
            throw stepErr('branch', t('admin.login.errNetwork', 'Network error while verifying branch "' + def + '".'));
          });
      })
      .then(function (r) {
        var def = String(repo.default_branch || REPO.branch);
        if (!r.ok) throw stepErr('branch', 'Branch "' + def + '" lookup failed (HTTP ' + r.status + ').');
        return r.json().then(function (b) {
          if (b && b.protected && level < 50) {
            throw stepErr('branch', t('admin.login.errMainPushDenied', 'Branch "' + def + '" is protected; direct push needs the Admin role.') + ' (' + roleName(level) + ')');
          }
          notify('branch', 'pass', 'Push to "' + def + '" allowed (' + roleName(level) + ')');
          return {
            verified: true,
            nonce: nonce,
            token: token,
            url: REPO.url,
            projectId: REPO.projectId,
            defaultBranch: def,
            targetBranch: def,
            fallbackBranch: def,
            username: user.login,
            displayName: user.name || user.login,
            accessLevel: level,
            role: level >= 40 ? 'superadmin' : 'developer',
            canPushMain: true,
            verifiedAt: Date.now(),
            lastActiveAt: Date.now()
          };
        });
      });
  }

  function api(token, method, path, body) {
    return fetch(repoApi() + path, {
      method: method,
      headers: headers(token, body !== undefined),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: 'no-store'
    }).then(function (r) {
      if (!r.ok) return httpErr(r, method + ' ' + path);
      return r.json();
    });
  }

  function branchExists(token, branch) {
    return fetch(repoApi() + '/branches/' + encodePath(branch), { headers: headers(token), cache: 'no-store' })
      .then(function (r) { return r.ok; });
  }

  function fileExists(token, path, ref) {
    return fetch(repoApi() + '/contents/' + encodePath(path) + '?ref=' + encodeURIComponent(ref), { headers: headers(token), cache: 'no-store' })
      .then(function (r) { return r.ok; });
  }

  /**
   * One atomic commit with many files via the Git Data API.
   * actions: [{action:'create'|'update'|'delete', file_path, content, encoding?:'base64'}]
   * When newBranch is true the branch is created from startBranch.
   */
  function commitFiles(token, opts) {
    var branch = opts.branch;
    var newBranch = Boolean(opts.newBranch);
    var baseRef = newBranch ? (opts.startBranch || REPO.branch) : branch;
    var actions = opts.actions || [];
    var parentSha = '';
    var treeItems = [];

    return api(token, 'GET', '/git/ref/heads/' + encodePath(baseRef))
      .then(function (ref) {
        parentSha = ref.object.sha;
        return api(token, 'GET', '/git/commits/' + parentSha);
      })
      .then(function (commit) {
        var baseTree = commit.tree.sha;
        var blobJobs = [];
        actions.forEach(function (a) {
          if (a.action === 'delete') {
            treeItems.push({ path: a.file_path, mode: '100644', type: 'blob', sha: null });
          } else if (a.encoding === 'base64') {
            blobJobs.push(api(token, 'POST', '/git/blobs', { content: a.content, encoding: 'base64' }).then(function (b) {
              treeItems.push({ path: a.file_path, mode: '100644', type: 'blob', sha: b.sha });
            }));
          } else {
            treeItems.push({ path: a.file_path, mode: '100644', type: 'blob', content: String(a.content == null ? '' : a.content) });
          }
        });
        return Promise.all(blobJobs).then(function () {
          return api(token, 'POST', '/git/trees', { base_tree: baseTree, tree: treeItems });
        });
      })
      .then(function (tree) {
        return api(token, 'POST', '/git/commits', { message: opts.message, tree: tree.sha, parents: [parentSha] });
      })
      .then(function (commit) {
        var refCall = newBranch
          ? api(token, 'POST', '/git/refs', { ref: 'refs/heads/' + branch, sha: commit.sha })
          : api(token, 'PATCH', '/git/refs/heads/' + encodePath(branch), { sha: commit.sha });
        return refCall.then(function () {
          return { id: commit.sha, short_id: commit.sha.slice(0, 7), url: commit.html_url || '' };
        });
      });
  }

  /** Lists files (name/path) under a repo directory, e.g. assets/icons. */
  function listDir(token, dir, ref) {
    var h = token ? headers(token) : { 'Accept': 'application/vnd.github+json' };
    return fetch(repoApi() + '/contents/' + encodePath(dir) + '?ref=' + encodeURIComponent(ref || REPO.branch), { headers: h, cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('GitHub contents HTTP ' + r.status);
        return r.json();
      });
  }

  var exported = {
    REPO: REPO,
    roleName: roleName,
    verifyAccess: verifyAccess,
    branchExists: branchExists,
    fileExists: fileExists,
    commitFiles: commitFiles,
    listDir: listDir,
    compareUrl: function (base, head) {
      return REPO.url + '/' + REPO.projectId + '/compare/' + encodeURIComponent(base) + '...' + encodeURIComponent(head) + '?expand=1';
    },
    actionsUrl: function () { return REPO.url + '/' + REPO.projectId + '/actions'; }
  };

  root.POUCHEN_GITHUB = exported;
  if (typeof module !== 'undefined' && module.exports) module.exports = exported;
})(typeof window !== 'undefined' ? window : globalThis);
