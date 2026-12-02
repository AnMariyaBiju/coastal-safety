filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the FISH_LIST with proper direct image URLs
old_fish_list = '''// Predefined fish list with images
const FISH_LIST = [
  { id: 'seerfish', name: 'Seerfish (Neymeen)', emoji: '🐟', image: 'https://5.imimg.com/data5/YN/VR/GLADMIN-54787984/seer-large-slices-ayikoora-neymeen-fish-1000x1000.png' },
  { id: 'sardine', name: 'Sardine (Mathi)', emoji: '🐟', image: 'https://images.unsplash.com/photo-1559025585-8b8e242bbb01?w=400&h=300&fit=crop' },
  { id: 'mackerel', name: 'Mackerel (Ayala)', emoji: '🐠', image: 'https://images.unsplash.com/photo-1510130387422-82bed34b37e9?w=400&h=300&fit=crop' },
  { id: 'prawn', name: 'Prawn (Chemmeen)', emoji: '🦐', image: 'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?w=400&h=300&fit=crop' },
  { id: 'tuna', name: 'Tuna (Choora)', emoji: '🐟', image: 'https://www.google.com/imgres?q=fresh%20tuna%20fish&imgurl=https%3A%2F%2Fwww.shutterstock.com%2Fimage-photo%2Fraw-tuna-fish-isolated-on-260nw-2696775761.jpg&imgrefurl=https%3A%2F%2Fwww.shutterstock.com%2Fsearch%2Ftuna-fish&docid=NSnR_9S8-q3LxM&tbnid=FH72oJrFloDvmM&vet=12ahUKEwjo5Zrfz4OTAxUFXWwGHXyZFuwQnPAOegQIGRAB..i&w=606&h=280&hcb=2&ved=2ahUKEwjo5Zrfz4OTAxUFXWwGHXyZFuwQnPAOegQIGRAB' },
  { id: 'pomfret', name: 'Pomfret (Avoli)', emoji: '🐟', image: 'https://www.indiamart.com/proddetail/black-pomfret-large-avoli-fish-20010918612.html?srsltid=AfmBOoryFEhrhvXaF5R0mCbRjO6t3W75-EB82XSWZONym74vPCVuIlwL' },
  { id: 'crab', name: 'Crab (Nandu)', emoji: '🦀', image: 'https://www.shutterstock.com/search/beach-crab?page=4' },
  { id: 'squid', name: 'Squid (Koonthal)', emoji: '🦑', image: 'https://www.onlyfreshstore.com/site/cart/create/65/squid-or-koonthal-or-kanava-small' },
  { id: 'lobster', name: 'Lobster', emoji: '🦞', image: 'https://www.google.com/imgres?q=Lobster&imgurl=https%3A%2F%2Fmedia.istockphoto.com%2Fid%2F1438227465%2Fphoto%2Fred-lobster-isolated-on-white-background-full-depth-of-field.jpg%3Fs%3D612x612%26w%3D0%26k%3D20%26c%3D-YPUGzpy5AjLGYrY7-7RpWCIFuDjFiGjkidCxskAZ24%3D&imgrefurl=https%3A%2F%2Fwww.istockphoto.com%2Fphotos%2Fpic-of-lobster&docid=h6WaMJ1bRKnFZM&tbnid=HceW7ECF4Fwq8M&vet=12ahUKEwibvLjd0IOTAxUBUGcHHczWOzsQnPAOegQIExAB..i&w=612&h=318&hcb=2&ved=2ahUKEwibvLjd0IOTAxUBUGcHHczWOzsQnPAOegQIExAB' },
  { id: 'shark', name: 'Shark (Sravu)', emoji: '🦈', image: 'https://www.britannica.com/animal/shark' },
  { id: 'karimeen', name: 'Karimeen (Pearlspot)', emoji: '🐟', image: 'https://vajiramandravi.com/current-affairs/pearl-spot-fish/' },
  { id: 'sole', name: 'Sole Fish (Manthal)', emoji: '🐟', image: 'https://epeedikaonline.com/product_detail/manthal-1kg-sole-fish' },
];'''

new_fish_list = '''// Predefined fish list with direct image URLs
const FISH_LIST = [
  { id: 'seerfish', name: 'Seerfish (Neymeen)', emoji: '🐟', color: '#0ea5e9' },
  { id: 'sardine', name: 'Sardine (Mathi)', emoji: '🐟', color: '#6366f1' },
  { id: 'mackerel', name: 'Mackerel (Ayala)', emoji: '🐠', color: '#22c55e' },
  { id: 'prawn', name: 'Prawn (Chemmeen)', emoji: '🦐', color: '#f97316' },
  { id: 'tuna', name: 'Tuna (Choora)', emoji: '🐟', color: '#1e40af' },
  { id: 'pomfret', name: 'Pomfret (Avoli)', emoji: '🐟', color: '#8b5cf6' },
  { id: 'crab', name: 'Crab (Nandu)', emoji: '🦀', color: '#dc2626' },
  { id: 'squid', name: 'Squid (Koonthal)', emoji: '🦑', color: '#ec4899' },
  { id: 'lobster', name: 'Lobster', emoji: '🦞', color: '#ef4444' },
  { id: 'shark', name: 'Shark (Sravu)', emoji: '🦈', color: '#64748b' },
  { id: 'karimeen', name: 'Karimeen (Pearlspot)', emoji: '🐟', color: '#14b8a6' },
  { id: 'sole', name: 'Sole Fish (Manthal)', emoji: '🐟', color: '#0d9488' },
];

// Get fish info by name
const getFishInfo = (fishName) => {
  const fish = FISH_LIST.find(f => 
    fishName?.toLowerCase().includes(f.id) || 
    f.id.includes(fishName?.toLowerCase() || '')
  );
  return fish || { id: 'default', name: fishName || 'Fish', emoji: '🐟', color: '#0ea5e9' };
};'''

content = content.replace(old_fish_list, new_fish_list)

# Replace the getFishImageUrl function
old_func = '''// Get fish image by name
const getFishImageUrl = (fishName) => {
  const fish = FISH_LIST.find(f => 
    fishName?.toLowerCase().includes(f.id) || 
    f.id.includes(fishName?.toLowerCase() || '')
  );
  return fish?.image || 'https://images.unsplash.com/photo-1544943910-4c1dc44aab44?w=400&h=300&fit=crop';
};'''

new_func = '''// Get fish display name for cards
const getFishDisplayName = (fishName) => {
  const fish = getFishInfo(fishName);
  return fish.name;
};'''

content = content.replace(old_func, new_func)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated FISH_LIST with colors instead of broken images!')
