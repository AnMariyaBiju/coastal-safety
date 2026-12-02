filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update the fish image function with predefined fish list and images
old_image_func = '''// Generate dynamic fish image based on fish name
const getFishImageUrl = (fishName, listingId) => {
  // Use Lorem Picsum for reliable random images
  const seed = listingId ? listingId.replace(/\D/g, '').slice(-4) || '123' : '456';
  return `https://picsum.photos/seed/${fishName}${seed}/400/300`;
};'''

new_image_func = '''// Predefined fish list with images
const FISH_LIST = [
  { id: 'seerfish', name: 'Seerfish (Neymeen)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400&h=300&fit=crop' },
  { id: 'sardine', name: 'Sardine (Mathi)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1559025585-8b8e242bbb01?w=400&h=300&fit=crop' },
  { id: 'mackerel', name: 'Mackerel (Ayala)', emoji: '🐠', image: 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&h=300&fit=crop' },
  { id: 'prawn', name: 'Prawn (Chemmeen)', emoji: '🦐', image: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400&h=300&fit=crop' },
  { id: 'tuna', name: 'Tuna (Choora)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1597733153203-a54d0fbc47de?w=400&h=300&fit=crop' },
  { id: 'pomfret', name: 'Pomfret (Avoli)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&h=300&fit=crop' },
  { id: 'crab', name: 'Crab (Nandu)', emoji: '🦀', image: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=400&h=300&fit=crop' },
  { id: 'squid', name: 'Squid (Koonthal)', emoji: '🦑', image: 'https://images.unsplash.com/photo-1590759668628-05b0fc34bb70?w=400&h=300&fit=crop' },
  { id: 'lobster', name: 'Lobster', emoji: '🦞', image: 'https://images.unsplash.com/photo-1559737558-2f5a35f4523b?w=400&h=300&fit=crop' },
  { id: 'shark', name: 'Shark (Sravu)', emoji: '🦈', image: 'https://images.unsplash.com/photo-1560275619-4cc5fa59d3ae?w=400&h=300&fit=crop' },
  { id: 'karimeen', name: 'Karimeen (Pearlspot)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400&h=300&fit=crop' },
  { id: 'sole', name: 'Sole Fish (Manthal)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=400&h=300&fit=crop' },
];

// Get fish image by name
const getFishImageUrl = (fishName) => {
  const fish = FISH_LIST.find(f => 
    fishName?.toLowerCase().includes(f.id) || 
    f.id.includes(fishName?.toLowerCase() || '')
  );
  return fish?.image || 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400&h=300&fit=crop';
};'''

content = content.replace(old_image_func, new_image_func)

# 2. Replace text input with select dropdown
old_input = '''<input
                    className="form-input"
                    type="text"
                    placeholder="Fish Name *"
                    value={newFishListing.fishName}
                    onChange={(e) => setNewFishListing({ ...newFishListing, fishName: e.target.value })}
                  />'''

new_select = '''<select
                    className="form-input"
                    value={newFishListing.fishName}
                    onChange={(e) => setNewFishListing({ ...newFishListing, fishName: e.target.value })}
                    required
                  >
                    <option value="">Select Fish Type *</option>
                    {FISH_LIST.map(fish => (
                      <option key={fish.id} value={fish.id}>
                        {fish.emoji} {fish.name}
                      </option>
                    ))}
                  </select>'''

content = content.replace(old_input, new_select)

# 3. Update image usage in listing card to not need listingId
old_img = '''<img src={getFishImageUrl(listing.fishName, listing._id)} alt={listing.fishName} className="fish-list-img" onError={(e) => { e.target.onerror = null; e.target.src = freshFish; }} />'''
new_img = '''<img src={getFishImageUrl(listing.fishName)} alt={listing.fishName} className="fish-list-img" onError={(e) => { e.target.onerror = null; e.target.src = freshFish; }} />'''

content = content.replace(old_img, new_img)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated FishermanDashboard with fish selection dropdown!')
