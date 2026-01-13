import json
import os
import uuid 
from pathlib import Path
from datetime import datetime # Importa datetime

# Nomes dos arquivos de dados
CARDAPIO_FILE = 'cardapio.json'
PEDIDOS_FILE = 'pedidos.json'

# --- Dados Padrão (para inicialização) ---

# Estrutura inicial do cardápio se o arquivo estiver vazio
CARDAPIO_PADRAO = [
    {
        "id": "cxb001", 
        "nome": "X-Burger Clássico", 
        "preco": 15.50, 
        "descricao": "Hambúrguer de carne, queijo e maionese no pão de brioche.",
        "categoria": "Lanches"
    },
    {
        "id": "por002", 
        "nome": "Batata Frita", 
        "preco": 8.00, 
        "descricao": "Porção de batatas fritas crocantes.",
        "categoria": "Porções"
    },
    {
        "id": "beb003", 
        "nome": "Refrigerante Lata", 
        "preco": 5.00, 
        "descricao": "Coca-Cola, Guaraná ou Soda.",
        "categoria": "Bebidas"
    }
]

# Lista inicial de pedidos (vazia)
PEDIDOS_PADRAO = []

# --- Funções de Manipulação de Arquivos ---

def salvar_dados(dados, filepath):
    """Salva os dados (dicionário ou lista) em formato JSON no caminho especificado."""
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            # Garante que o JSON é salvo com indentação e caracteres UTF-8
            json.dump(dados, f, indent=4, ensure_ascii=False)
    except IOError as e:
        print(f"Erro ao salvar dados em {filepath}: {e}")

def ler_dados(filepath):
    """Lê e retorna o conteúdo de um arquivo JSON. Retorna o padrão em caso de erro."""
    try:
        # Verifica se o arquivo existe e se não está vazio
        if not Path(filepath).exists() or os.path.getsize(filepath) == 0:
            print(f"Aviso: O arquivo {filepath} está vazio ou não existe. Retornando dados padrão.")
            # Retorna o valor padrão dependendo do arquivo
            if filepath == CARDAPIO_FILE:
                return CARDAPIO_PADRAO
            return PEDIDOS_PADRAO
            
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except json.JSONDecodeError as e:
        # Pega o erro de JSON inválido, que era o problema principal (Expecting value...)
        print(f"Erro ao ler dados de {filepath}: {e}. O arquivo pode estar corrompido. Retornando dados padrão.")
        if filepath == CARDAPIO_FILE:
            return CARDAPIO_PADRAO
        return PEDIDOS_PADRAO
    except IOError as e:
        print(f"Erro de I/O ao ler {filepath}: {e}. Retornando dados padrão.")
        if filepath == CARDAPIO_FILE:
            return CARDAPIO_PADRAO
        return PEDIDOS_PADRAO

# --- Funções Específicas de Pedidos/Cardápio ---

def inicializar_dados():
    """Garante que os arquivos de cardápio e pedidos existam com dados válidos."""
    # Inicializa CARDAPIO_FILE
    if not Path(CARDAPIO_FILE).exists() or os.path.getsize(CARDAPIO_FILE) == 0:
        salvar_dados(CARDAPIO_PADRAO, CARDAPIO_FILE)
        print(f"Arquivo '{CARDAPIO_FILE}' criado com dados padrão.")

    # Inicializa PEDIDOS_FILE
    if not Path(PEDIDOS_FILE).exists() or os.path.getsize(PEDIDOS_FILE) == 0:
        salvar_dados(PEDIDOS_PADRAO, PEDIDOS_FILE)
        print(f"Arquivo '{PEDIDOS_FILE}' criado (lista de pedidos vazia).")


def ler_cardapio():
    """Lê e retorna o cardápio."""
    return ler_dados(CARDAPIO_FILE)

def ler_pedidos():
    """Lê e retorna a lista de pedidos."""
    return ler_dados(PEDIDOS_FILE)
    
def salvar_pedidos(pedidos):
    """Salva a lista atual de pedidos."""
    salvar_dados(pedidos, PEDIDOS_FILE)
    
def adicionar_pedido(dados_pedido):
    """Adiciona um novo pedido à lista com status inicial 'EM PREPARO' e ID único."""
    pedidos = ler_pedidos()
    
    # Gera um ID único e uma versão curta (primeiros 4 chars)
    pedido_id = str(uuid.uuid4())
    pedido_id_curto = pedido_id[:4].upper()
    
    # Cria o novo objeto de pedido
    novo_pedido = {
        "pedido_id": pedido_id,
        "pedido_id_curto": pedido_id_curto,
        "data_hora": datetime.now().isoformat(), # CRÍTICO: Usa datetime para timestamp
        "cliente_info": dados_pedido.get('cliente_info', 'Balcão'),
        "valor_total": dados_pedido.get('valor_total', 0.00),
        "itens": dados_pedido.get('itens', []),
        "status_preparacao": "EM PREPARO" # Status inicial
    }
    
    pedidos.insert(0, novo_pedido) # Adiciona no início da lista (mais novos primeiro)
    salvar_pedidos(pedidos)
    return novo_pedido

def atualizar_status_pedido(pedido_id, novo_status):
    """Atualiza o status de um pedido específico."""
    pedidos = ler_pedidos()
    
    for pedido in pedidos:
        if pedido['pedido_id'] == pedido_id:
            pedido['status_preparacao'] = novo_status
            salvar_pedidos(pedidos)
            return pedido # Retorna o pedido atualizado
            
    return None # Retorna None se o pedido não for encontrado
# -*- coding: utf-8 -*-
#
# Script simples para calcular o fatorial de um número inteiro não negativo.
#
def calcular_fatorial(n):
    """
    Calcula o fatorial de um número n.
    Fatorial de 0 é 1. Para n > 0, é o produto de todos os inteiros positivos até n.
    """
    # Verifica se o número é negativo
    if n < 0:
        return "Erro: O fatorial não está definido para números negativos."
    # Fatorial de 0 é 1
    elif n == 0:
        return 1
    # Calcula o fatorial
    else:
        resultado = 1
        for i in range(1, n + 1):
            resultado *= i
        return resultado

# Exemplo de uso
numero_exemplo = 5
fatorial = calcular_fatorial(numero_exemplo)

# Exibe o resultado
print(f"O número escolhido é: {numero_exemplo}")
print(f"O fatorial de {numero_exemplo} é: {fatorial}")

# Outro exemplo
outro_numero = 7
print(f"\nCalculando para outro número ({outro_numero}): {calcular_fatorial(outro_numero)}")