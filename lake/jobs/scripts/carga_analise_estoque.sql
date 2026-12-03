WITH
arvore_produtos AS (
  SELECT 
          id_prod,
          ds_prod
      FROM arvore
),
estoque_base AS (
  SELECT 
          id_prod,
          qt_estoque
      FROM estoque
),
venda_consolidada AS (
  SELECT 
          id_prod,
          SUM(qt_venda) AS qt_venda
      FROM venda
      GROUP BY id_prod
),
posicao_estoque AS (
  SELECT 
          a.id_prod,
          a.ds_prod,
          COALESCE(e.qt_estoque, 0) AS estoque_inicial,
          COALESCE(v.qt_venda, 0) AS qt_venda,
          COALESCE(e.qt_estoque, 0) - COALESCE(v.qt_venda, 0) AS estoque_saldo
      FROM arvore_produtos a
      LEFT JOIN estoque_base e ON a.id_prod = e.id_prod
      LEFT JOIN venda_consolidada v ON a.id_prod = v.id_prod
),
analise_estoque_seguranca AS (
  SELECT 
          id_prod,
          ds_prod,
          estoque_inicial,
          qt_venda,
          estoque_saldo,
          CASE 
              WHEN estoque_saldo < (estoque_inicial * 0.5) THEN 'Estoque abaixo do nível de segurança'
              ELSE 'Estoque regular'
          END AS alerta_estoque
      FROM posicao_estoque
)
SELECT * FROM analise_estoque_seguranca;