-- StockMaster Pro — Dados Iniciais (Seed)
-- Execute após as migrações para popular categorias e produtos padrão

INSERT INTO public.categorias (nome, descricao)
VALUES
  ('Eletrônicos', 'Computadores, periféricos e componentes eletrônicos'),
  ('Escritório', 'Suprimentos de papelaria e mobiliário corporativo'),
  ('Limpeza', 'Produtos de higiene e conservação'),
  ('Ferramentas', 'Equipamentos e ferramentas de manutenção'),
  ('Embalagens', 'Caixas, fitas e materiais de expedição')
ON CONFLICT (nome) DO NOTHING;

-- Produtos Iniciais
INSERT INTO public.produtos (nome, sku, descricao, categoria_id, quantidade, estoque_minimo, preco_unitario, ativo)
SELECT v.nome, v.sku, v.descricao, c.id, v.quantidade, v.estoque_minimo, v.preco_unitario, v.ativo
FROM (
  VALUES
    ('Notebook Dell Inspiron 15', 'ELE-001', 'Notebook corporativo i5 16GB RAM SSD 512GB', 'Eletrônicos', 12, 3, 4299.90, TRUE),
    ('Monitor LG UltraWide 29"', 'ELE-002', 'Monitor IPS Full HD 29 polegadas', 'Eletrônicos', 8, 2, 1349.00, TRUE),
    ('Teclado Mecânico Logitech', 'ELE-003', 'Teclado sem fio ABNT2 com switch tátil', 'Eletrônicos', 25, 5, 389.50, TRUE),
    ('Mouse Ergonômico Vertical', 'ELE-004', 'Mouse sem fio USB-C recarregável', 'Eletrônicos', 4, 5, 179.90, TRUE),
    ('Papel Sulfite A4 500 Folhas', 'ESC-001', 'Resma de papel A4 75g branco', 'Escritório', 60, 15, 29.90, TRUE),
    ('Cadeira Ergonômica Mesh', 'ESC-002', 'Cadeira giratória com apoio lombar ajustável', 'Escritório', 6, 2, 899.00, TRUE),
    ('Caneta Esferográfica Azul (Cx 50)', 'ESC-003', 'Caixa com 50 unidades ponta média 1.0mm', 'Escritório', 18, 5, 42.00, TRUE),
    ('Detergente Neutro 5L', 'LIM-001', 'Galão de detergente concentrado para limpeza geral', 'Limpeza', 14, 4, 34.50, TRUE),
    ('Álcool 70% Líquido 1L', 'LIM-002', 'Álcool etílico hidratado para higienização', 'Limpeza', 3, 6, 12.90, TRUE),
    ('Papel Toalha Interfolha (1000 fls)', 'LIM-003', 'Fardo com 1000 folhas folha dupla', 'Limpeza', 22, 8, 24.00, TRUE),
    ('Furadeira de Impacto 650W', 'FER-001', 'Furadeira elétrica 220V com maleta e brocas', 'Ferramentas', 5, 2, 349.90, TRUE),
    ('Jogo de Chaves de Fenda/Phillips', 'FER-002', 'Kit com 10 chaves imantadas em aço cromo-vanádio', 'Ferramentas', 11, 3, 89.90, TRUE),
    ('Caixa de Papelão 40x30x20cm', 'EMB-001', 'Caixa onda simples para envios e-commerce', 'Embalagens', 120, 30, 4.50, TRUE),
    ('Fita Adesiva Transparente 45mmx45m', 'EMB-002', 'Rolo de fita acrílica para fechamento de caixas', 'Embalagens', 45, 10, 6.90, TRUE),
    ('Plástico Bolha Bobina 1,20x50m', 'EMB-003', 'Bobina de plástico bolha para proteção de cargas', 'Embalagens', 7, 3, 98.00, TRUE)
) AS v(nome, sku, descricao, nome_categoria, quantidade, estoque_minimo, preco_unitario, ativo)
JOIN public.categorias c ON c.nome = v.nome_categoria
ON CONFLICT (sku) DO NOTHING;
