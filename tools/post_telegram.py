"""Post today's KChingu article to a Telegram channel (Bot API). Needs TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID."""
import json, os, sys, urllib.parse, urllib.request
from social_common import pick_today, caption

token, chat = os.environ.get('TELEGRAM_BOT_TOKEN'), os.environ.get('TELEGRAM_CHAT_ID')
slug, fm, _ = pick_today()
text = caption(slug, fm, 'telegram')
if '--dry-run' in sys.argv or not (token and chat):
    print('(dry run)' if token else 'TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not set: dry run'); print(text); sys.exit(0)
data = urllib.parse.urlencode({'chat_id': chat, 'text': text}).encode()
try:
    r = json.load(urllib.request.urlopen(f'https://api.telegram.org/bot{token}/sendMessage', data, timeout=30))
    print('posted:', slug, r.get('ok'))
except urllib.error.HTTPError as e:
    print('Telegram error:', e.code, json.load(e).get('description')); sys.exit(1)
