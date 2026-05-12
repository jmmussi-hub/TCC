# Pesquisa TCC — A Arquitetura da Escolha no Consumo Digital

Site estático que serve como instrumento de coleta da pesquisa experimental
do TCC em Ciências Econômicas (PUC Minas) sobre nudges digitais.

**Pesquisador:** João Marco L. V. Mussi
**Orientador:** Prof. Erich Vale

---

## O que esse site faz

1. Mostra uma landing page institucional.
2. Sorteia 1 de 4 cenários experimentais (controle, escassez, prova social, ancoragem).
3. Apresenta o cenário (imagem) + perguntas Likert + checagem de manipulação.
4. Coleta respostas e:
   - salva sempre em `localStorage` (offline-first),
   - envia, se configurado, para um endpoint Formspree.
5. Impede que o mesmo navegador participe duas vezes.

---

## Estrutura

```
site/
├── index.html       # SPA com todas as telas (landing → demografia → cenário → percepção → obrigado)
├── styles.css       # estilos compartilhados
├── script.js        # lógica (aleatorização, formulário, envio)
├── admin.html       # painel do pesquisador (export CSV/JSON)
├── images/          # 4 mockups dos cenários (A, B, C, D)
└── README.md
```

---

## Como configurar o backend (Formspree)

1. Acesse https://formspree.io e crie uma conta (free tier basta).
2. Crie um novo form. Você recebe um endpoint como
   `https://formspree.io/f/abcd1234`.
3. Abra `script.js` e cole o endpoint na constante:
   ```js
   const CONFIG = {
     formspreeEndpoint: "https://formspree.io/f/abcd1234",
     ...
   };
   ```
4. Faça commit + push. Pronto: respostas chegam por e-mail e ficam disponíveis
   para export CSV no dashboard do Formspree.

> Enquanto o endpoint estiver vazio (`""`), as respostas ficam **só no
> `localStorage`** de quem responder. Útil pra pré-teste, mas
> **não use assim na coleta real** — você só verá os dados do dispositivo
> em que a pessoa respondeu.

---

## Como rodar localmente

Por ser estático, basta abrir o `index.html` no navegador. Mas para que o
fetch e o caminho das imagens funcionem corretamente, prefira servir via HTTP:

```powershell
# na pasta site/
python -m http.server 8080
# depois abra http://localhost:8080
```

Ou use a extensão "Live Server" no VS Code.

---

## Painel admin (`/admin.html`)

- Senha padrão: `puc-minas-2025` (hash SHA-256 hardcoded no arquivo).
- Para trocar a senha, gere uma nova hash no console do navegador:
  ```js
  await (async s => {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  })("MINHA_NOVA_SENHA");
  ```
- Cole o resultado em `SENHA_HASH` dentro de `admin.html`.
- O painel mostra respostas salvas **neste navegador**. Os dados reais da
  pesquisa ficam no Formspree.

**Atalhos úteis do painel:**
- Baixar CSV / JSON
- Apagar respostas locais (não afeta o Formspree)
- Resetar bloco de aleatorização (zera a fila de cenários do dispositivo)
- Liberar participação neste navegador (para testar de novo)

---

## Deploy

### Vercel (recomendado)
1. Faça push do conteúdo dessa pasta para um repo no GitHub.
2. Em https://vercel.com/new, importe o repo. Sem configuração — é estático.
3. Vercel devolve uma URL tipo `pesquisa-tcc.vercel.app`.

### Netlify
1. `Drag-and-drop` da pasta `site/` em https://app.netlify.com/drop.

### GitHub Pages
1. Push para `main`.
2. Em **Settings → Pages**, aponte para `main` / root.

---

## Sobre a aleatorização

A aleatorização é por **bloco no dispositivo**: o JS embaralha `[A,B,C,D]`
e atribui um cenário por vez. Como cada visitante só responde uma vez, isso
não garante balanceamento global entre todos os participantes — mas, com
n ≥ 120, a aleatoriedade pura fica próxima do equilíbrio. O painel admin (e
o Formspree) permitem verificar o balanceamento conforme as respostas chegam.

Se o balanceamento desviar muito (ex.: cenário X com bem menos respostas),
você pode editar `sortearCenario()` em `script.js` para forçar pesos
diferentes durante a coleta restante.

---

## Checklist antes da coleta massiva

- [ ] Endpoint do Formspree configurado em `script.js`
- [ ] Senha do admin trocada em `admin.html`
- [ ] Imagens carregam corretamente em mobile (4G)
- [ ] Pré-teste com 5–10 pessoas
- [ ] URL pública testada em iPhone Safari, Android Chrome, desktop
- [ ] Confirmar que o campo `cenario` aparece em cada resposta no Formspree
- [ ] Confirmar que P8/P9 mudam corretamente conforme o cenário sorteado
