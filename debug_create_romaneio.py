import requests
import json
import sqlite3

def get_pedido_id():
    # Get a 'PRONTO' and 'ENTREGA' order to simulate real scenario
    conn = sqlite3.connect('lanchonete.db')
    cursor = conn.cursor()
    row = cursor.execute("SELECT id FROM pedidos WHERE tipo_entrega='ENTREGA' AND status='PRONTO' LIMIT 1").fetchone()
    conn.close()
    if row:
        return row[0]
    return "fake-id"

def test_create_romaneio():
    pid = get_pedido_id()
    print(f"Using Pedido ID: {pid}")

    payload = {
        "motorista": "Test Driver",
        "pedidos": [pid]  # Sending as list of strings
    }
    
    try:
        url = "http://127.0.0.1:5000/api/romaneios"
        print(f"POST {url} with {json.dumps(payload)}")
        r = requests.post(url, json=payload)
        
        print(f"Status: {r.status_code}")
        print(f"Response: {r.text}")
    except Exception as e:
        print(f"Connection Error: {e}")

if __name__ == "__main__":
    test_create_romaneio()
