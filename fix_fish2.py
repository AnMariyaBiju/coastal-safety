filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace static fish image with dynamic image
old_code = '''<div className="fish-img-container">
                      <img src={freshFish} alt="Fresh Fish" className="fish-list-img" />
                    </div>'''

new_code = '''<div className="fish-img-container">
                      <img src={getFishImageUrl(listing.fishName, listing._id)} alt={listing.fishName} className="fish-list-img" onError={(e) => { e.target.onerror = null; e.target.src = freshFish; }} />
                    </div>'''

content = content.replace(old_code, new_code)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated fish listing card with dynamic images!')
