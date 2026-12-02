filepath = 'src/components/FishermanDashboard.css'

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the fish-img-container CSS
old_css = '''.fish-img-container {
    height: 150px;
    margin: -20px -20px 20px -20px;
    overflow: hidden;
    border-radius: 12px 12px 0 0;
}

.fish-list-img {
    width: 100%;
    height: 100%;
    object-fit: cover;'''

new_css = '''.fish-img-container {
    height: 150px;
    margin: -20px -20px 20px -20px;
    overflow: hidden;
    border-radius: 12px 12px 0 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
}

.fish-emoji-display {
    font-size: 4rem;
    filter: drop-shadow(0 4px 8px rgba(0,0,0,0.2));
    animation: fishFloat 2s ease-in-out infinite;
}

@keyframes fishFloat {
    0%, 100% { transform: translateY(0) rotate(0deg); }
    50% { transform: translateY(-8px) rotate(3deg); }
}

.fish-name-overlay {
    position: absolute;
    bottom: 10px;
    background: rgba(255,255,255,0.95);
    padding: 4px 12px;
    border-radius: 20px;
    font-size: 0.75rem;
    font-weight: 700;
    color: #334155;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
}

.fish-list-img {
    width: 100%;
    height: 100%;
    object-fit: cover;'''

content = content.replace(old_css, new_css)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

print('Updated CSS for fish emoji display!')
