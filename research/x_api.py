"""Small read-only X API adapter. No content is stored on disk."""
import json
import re
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

API = 'https://api.x.com/2/'

class LookupError(Exception):
    def __init__(self, code, message):
        super().__init__(message)
        self.code = code

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def request_json(path, params, token):
    url = API + path + '?' + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={'Authorization': f'Bearer {token}', 'Accept': 'application/json'})
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=15) as response:
            payload = response.read(2_000_001)
            if len(payload) > 2_000_000:
                raise LookupError(502, 'X returned an unexpectedly large response.')
            return json.loads(payload)
    except urllib.error.HTTPError as exc:
        messages = {401: 'X rejected the app token. Check developer configuration.',
                    402: 'X reports insufficient credits or billing access.',
                    403: 'X denied access. Check your API access and account visibility.',
                    404: 'Account was not found or is unavailable.',
                    429: 'X rate limit reached. Wait before trying again.'}
        raise LookupError(exc.code if exc.code in messages else 502, messages.get(exc.code, 'X could not complete the request.')) from None
    except (urllib.error.URLError, TimeoutError, OSError, ValueError):
        raise LookupError(502, 'Could not reach X or read its response. Try again later.') from None

def metric(obj, key):
    value = obj.get(key) if isinstance(obj, dict) else None
    return value if type(value) is int and value >= 0 else None

def lookup(username, token, fetch=request_json):
    username = username.strip().removeprefix('@') if isinstance(username, str) else ''
    if not re.fullmatch(r'[A-Za-z0-9_]{1,15}', username):
        raise LookupError(400, 'Enter a username with 1–15 letters, numbers or underscores.')
    if not token:
        raise LookupError(503, 'The server has no X API bearer token configured.')
    user_response = fetch(f'users/by/username/{username}', {'user.fields': 'description,protected,public_metrics'}, token)
    if not isinstance(user_response, dict) or not isinstance(user_response.get('data'), dict):
        raise LookupError(404, 'Account was not found or is unavailable.')
    user = user_response['data']
    uid = str(user.get('id', ''))
    if not re.fullmatch(r'[0-9]{1,19}', uid):
        raise LookupError(502, 'X returned an incomplete account response.')
    if user.get('protected'):
        raise LookupError(403, 'This account is protected; this demo only looks up public posts.')
    result = fetch(f'users/{uid}/tweets', {'max_results':'10', 'post.fields':'created_at,public_metrics,attachments',
        'expansions':'attachments.media_keys', 'media.fields':'type,width,height,duration_ms'}, token)
    if not isinstance(result, dict) or not isinstance(result.get('data', []), list):
        raise LookupError(502, 'X returned an incomplete post response.')
    raw_media = result.get('includes', {}).get('media', []) if isinstance(result.get('includes'), dict) else []
    if not isinstance(raw_media, list): raw_media = []
    media_by_key = {m.get('media_key'): m for m in raw_media if isinstance(m, dict) and isinstance(m.get('media_key'), str)}
    posts = []
    for post in result.get('data', []):
        if not isinstance(post, dict) or not isinstance(post.get('id'), str):
            continue
        attachments = post.get('attachments') if isinstance(post.get('attachments'), dict) else {}
        keys = attachments.get('media_keys', [])
        if not isinstance(keys, list): keys = []
        media = []
        for key in keys:
            source = media_by_key.get(key, {}) if isinstance(key, str) else {}
            media.append({'type': source.get('type', 'unknown'), 'width': source.get('width'), 'height': source.get('height'), 'durationMs': source.get('duration_ms')})
        metrics = post.get('public_metrics')
        posts.append({'id': post['id'], 'text': post.get('text') if isinstance(post.get('text'), str) else 'Text unavailable',
                      'createdAt': post.get('created_at'), 'likes': metric(metrics, 'like_count'),
                      'reposts': metric(metrics, 'repost_count') if metric(metrics, 'repost_count') is not None else metric(metrics, 'retweet_count'), 'replies': metric(metrics, 'reply_count'), 'media': media})
    partial = bool(result.get('errors')) or bool(user_response.get('errors'))
    next_page = bool(result.get('meta', {}).get('next_token')) if isinstance(result.get('meta'), dict) else False
    name = user.get('name') if isinstance(user.get('name'), str) else username
    handle = user.get('username') if isinstance(user.get('username'), str) and re.fullmatch(r'[A-Za-z0-9_]{1,15}', user['username']) else username
    bio = user.get('description') if isinstance(user.get('description'), str) else ''
    return {'id': uid, 'name': name, 'handle': '@' + handle,
            'bio': bio, 'followers': metric(user.get('public_metrics'), 'followers_count'),
            'snapshotAt': datetime.now(timezone.utc).isoformat(), 'posts': posts, 'live': True,
            'coverage': f'{len(posts)} returned · first page only' + (' · more may be available' if next_page else '') + (' · partial response' if partial else '')}
