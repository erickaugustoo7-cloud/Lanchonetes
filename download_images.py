import os
import requests

# Configuração
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, 'static', 'img')

# Criar diretório se não existir
if not os.path.exists(STATIC_DIR):
    os.makedirs(STATIC_DIR)
    print(f"Diretório criado: {STATIC_DIR}")

# Mapeamento de imagens para baixar (URLs confiáveis do Picsum/Unsplash Source)
images = {
    "burger.jpg": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500&q=80",
    "soda.jpg": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&q=80",
    "fries.jpg": "https://images.unsplash.com/photo-1573080496987-a199f8cd40fd?w=500&q=80",
    "icecream.jpg": "https://images.unsplash.com/photo-1497034825429-c343d7c6a68f?w=500&q=80",
    "combo.jpg": "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?w=500&q=80",
    "bacon.jpg": "https://images.unsplash.com/photo-1606851094655-b2593a9af63f?w=500&q=80",
    "pizza.jpg": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500&q=80"
}

print("Baixando imagens...")

for filename, url in images.items():
    filepath = os.path.join(STATIC_DIR, filename)
    try:
        response = requests.get(url, timeout=10)
        if response.status_code == 200:
            with open(filepath, 'wb') as f:
                f.write(response.content)
            print(f"✅ Sucesso: {filename}")
        else:
            print(f"❌ Erro ao baixar {filename}: Status {response.status_code}")
    except Exception as e:
        print(f"❌ Erro ao baixar {filename}: {str(e)}")

print("\nConcluído! Imagens salvas em static/img/")
