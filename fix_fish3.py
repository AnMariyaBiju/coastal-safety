filepath = 'src/components/FishermanDashboard.js'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the getFishImageUrl function with a working solution
old_func = '''// Generate dynamic fish image based on fish name
const getFishImageUrl = (fishName, listingId) => {
  const fishSearchTerms = {
    'seerfish': 'kingfish', 'neymeen': 'kingfish', 'prawn': 'shrimp', 'shrimp': 'shrimp',
    'mackerel': 'mackerel', 'ayala': 'mackerel', 'sardine': 'sardine', 'mathi': 'sardine',
    'tuna': 'tuna', 'choora': 'tuna', 'pomfret': 'pomfret', 'avoli': 'pomfret',
    'crab': 'crab', 'nandu': 'crab', 'squid': 'squid', 'koonthal': 'squid',
    'lobster': 'lobster', 'shark': 'shark'
  };
  const normalizedName = (fishName || '').toLowerCase().trim();
  let searchTerm = 'fish,seafood';
  for (const [key, term] of Object.entries(fishSearchTerms)) {
    if (normalizedName.includes(key)) { searchTerm = term; break; }
  }
  const seed = listingId || (fishName || '').split('').reduce((a, b) => a + b.charCodeAt(0), 0);
  return `https://source.unsplash.com/400x300/?${searchTerm}&sig=${seed}`;
};'''

new_func = '''// Generate dynamic fish image based on fish name
const getFishImageUrl = (fishName, listingId) => {
  // Use Lorem Picsum for reliable random images
  const seed = listingId ? listingId.replace(/\D/g, '').slice(-4) || '123' : '456';
  return `https://picsum.photos/seed/${fishName}${seed}/400/300`;
};

// Get fish-specific gradient and emoji for visual display
const getFishStyle = (fishName) => {
  const styles = {
    'sardine': { gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)', emoji: '\U0001F41F' },
    'mathi': { gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)', emoji: '\U0001F41F' },
    'seerfish': { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '\U0001F41F' },
    'neymeen': { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '\U0001F41F' },
    'prawn': { gradient: 'linear-gradient(135deg, #f97316, #ea580c)', emoji: '\U0001F990' },
    'shrimp': { gradient: 'linear-gradient(135deg, #f97316, #ea580c)', emoji: '\U0001F990' },
    'mackerel': { gradient: 'linear-gradient(135deg, #22c55e, #16a34a)', emoji: '\U0001F420' },
    'ayala': { gradient: 'linear-gradient(135deg, #22c55e, #16a34a)', emoji: '\U0001F420' },
    'tuna': { gradient: 'linear-gradient(135deg, #1e40af, #1e3a8a)', emoji: '\U0001F41F' },
    'choora': { gradient: 'linear-gradient(135deg, #1e40af, #1e3a8a)', emoji: '\U0001F41F' },
    'pomfret': { gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', emoji: '\U0001F41F' },
    'avoli': { gradient: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', emoji: '\U0001F41F' },
    'crab': { gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)', emoji: '\U0001F980' },
    'nandu': { gradient: 'linear-gradient(135deg, #dc2626, #b91c1c)', emoji: '\U0001F980' },
    'squid': { gradient: 'linear-gradient(135deg, #ec4899, #db2777)', emoji: '\U0001F991' },
    'koonthal': { gradient: 'linear-gradient(135deg, #ec4899, #db2777)', emoji: '\U0001F991' },
    'lobster': { gradient: 'linear-gradient(135deg, #ef4444, #dc2626)', emoji: '\U0001F99E' },
    'shark': { gradient: 'linear-gradient(135deg, #64748b, #475569)', emoji: '\U0001F988' },
  };
  const normalizedName = (fishName || '').toLowerCase().trim();
  for (const [key, value] of Object.entries(styles)) {
    if (normalizedName.includes(key)) return value;
  }
  return { gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)', emoji: '\U0001F41F' };
};'''

content = content.replace(old_func, new_func)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated fish image function with Lorem Picsum!')


