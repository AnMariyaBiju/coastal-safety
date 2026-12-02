filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the image tag with a colored placeholder with emoji
old_card = '''<div className="fish-img-container">
                      <img src={getFishImageUrl(listing.fishName)} alt={listing.fishName} className="fish-list-img" onError={(e) => { e.target.onerror = null; e.target.src = freshFish; }} />
                    </div>'''

new_card = '''<div className="fish-img-container" style={{ background: getFishInfo(listing.fishName).color }}>
                      <span className="fish-emoji-display">{getFishInfo(listing.fishName).emoji}</span>
                      <span className="fish-name-overlay">{getFishInfo(listing.fishName).name}</span>
                    </div>'''

content = content.replace(old_card, new_card)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated fish card display with colored emoji placeholder!')
