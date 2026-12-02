import re

filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Fix the return statement - replace broken URL with proper template literal
content = content.replace(
    "return \\https://source.unsplash.com/400x300/?\\&sig=\\\\;",
    'return `https://source.unsplash.com/400x300/?${searchTerm}&sig=${seed}`;'
)

# Fix emojis
emoji_fixes = {
    "'prawn': { emoji: '??',": "'prawn': { emoji: '\U0001F990',",
    "'crab': { emoji: '??',": "'crab': { emoji: '\U0001F980',",
    "'squid': { emoji: '??',": "'squid': { emoji: '\U0001F991',",
    "'lobster': { emoji: '??',": "'lobster': { emoji: '\U0001F99E',",
    "'shark': { emoji: '??',": "'shark': { emoji: '\U0001F988',",
    "'mackerel': { emoji: '??',": "'mackerel': { emoji: '\U0001F420',",
    "return { emoji: '??',": "return { emoji: '\U0001F41F',",
}

for old, new in emoji_fixes.items():
    content = content.replace(old, new)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Fixed FishermanDashboard.js successfully!')
