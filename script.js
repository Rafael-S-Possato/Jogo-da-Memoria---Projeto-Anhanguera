
const simbolos = [
    "🐱", "🐶", "🐸", "🦊",
    "🐱", "🐶", "🐸", "🦊",
    "🐼", "🐵", "🐼", "🐵",
    "🦁", "🐯", "🦁", "🐯"
];

const tabuleiro = document.getElementById("tabuleiro");
const contador = document.getElementById("movimentos");
const mensagem = document.getElementById("mensagem");
const botao = document.getElementById("embaralhar");

let primeiraCarta = null;
let segundaCarta = null;

let movimentos = 0;
let paresEncontrados = 0;
let bloqueado = false;
let embaralhando = false;

let timeoutVirada = null;
let timeoutVitoria = null;

const movimentoReduzido = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;

// Embaralhar usando Fisher-Yates
function embaralhar(array) {
    const copia = [...array];

    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia;
}

// Criar carta
function criarCarta(simbolo) {
    const slot = document.createElement("div");

    slot.className = "carta-slot";
    slot.dataset.simbolo = simbolo;

    slot.innerHTML = `
        <div class="carta-inner">
            <div class="face verso">?</div>
            <div class="face frente">${simbolo}</div>
        </div>
    `;

    slot.addEventListener("click", () => virarCarta(slot));

    return slot;
}

// Montar tabuleiro
function criarTabuleiro() {
    tabuleiro.innerHTML = "";

    embaralhar(simbolos).forEach(simbolo => {
        tabuleiro.appendChild(criarCarta(simbolo));
    });
}

// Virar carta
function virarCarta(carta) {
    if (bloqueado || embaralhando) return;

    if (
        carta.classList.contains("aberta") ||
        carta.classList.contains("encontrada")
    ) {
        return;
    }

    carta.classList.add("aberta");

    carta.querySelector(".carta-inner")
        .classList.add("aberta");

    if (primeiraCarta === null) {
        primeiraCarta = carta;
        return;
    }

    segundaCarta = carta;

    movimentos++;
    contador.textContent = movimentos;

    verificarPar();
}

// Verificar pares
function verificarPar() {
    const combinam =
        primeiraCarta.dataset.simbolo ===
        segundaCarta.dataset.simbolo;

    if (combinam) {
        primeiraCarta.classList.add("encontrada");
        segundaCarta.classList.add("encontrada");

        paresEncontrados++;

        limparSelecao();
        verificarVitoria();

    } else {
        bloqueado = true;

        timeoutVirada = setTimeout(() => {
            fecharCarta(primeiraCarta);
            fecharCarta(segundaCarta);

            timeoutVirada = null;

            limparSelecao();
        }, 1000);
    }
}

// Fechar carta
function fecharCarta(carta) {
    carta.classList.remove("aberta");

    carta.querySelector(".carta-inner")
        .classList.remove("aberta");
}

// Limpar seleção
function limparSelecao() {
    primeiraCarta = null;
    segundaCarta = null;
    bloqueado = false;
}

// Verificar vitória
function verificarVitoria() {
    if (paresEncontrados === simbolos.length / 2) {
        bloqueado = true;

        mensagem.textContent =
            `🏆 Você venceu com ${movimentos} movimentos!`;

        timeoutVitoria = setTimeout(() => {
            alert(
                `Parabéns! Você encontrou todos os pares em ${movimentos} movimentos!`
            );

            timeoutVitoria = null;
        }, 400);
    }
}

// Executar animação e aguardar conclusão
async function animar(elemento, quadros, opcoes) {
    const animacao = elemento.animate(quadros, opcoes);

    try {
        await animacao.finished;
    } catch (erro) {
        // Animação cancelada
    }

    animacao.cancel();
}

// Criar monte central
function criarMonte(x, y, tamanho) {
    const monte = document.createElement("div");

    monte.className = "monte";

    monte.style.left = `${x}px`;
    monte.style.top = `${y}px`;

    monte.style.width = `${tamanho}px`;
    monte.style.height = `${tamanho}px`;

    monte.innerHTML = `
        <div class="monte-inner">
            <div class="monte-face"></div>
            <div class="monte-face monte-lado2"></div>
        </div>
    `;

    document.body.appendChild(monte);

    return monte;
}

// Reiniciar e embaralhar
async function reiniciarJogo() {

    if (embaralhando) return;

    embaralhando = true;
    bloqueado = true;
    botao.disabled = true;

    clearTimeout(timeoutVirada);
    clearTimeout(timeoutVitoria);

    timeoutVirada = null;
    timeoutVitoria = null;

    primeiraCarta = null;
    segundaCarta = null;

    movimentos = 0;
    paresEncontrados = 0;

    contador.textContent = "0";
    mensagem.textContent = "Recolhendo as cartas...";

    const cartas = [...tabuleiro.children];

    // Fechar todas as cartas
    cartas.forEach(carta => {
        fecharCarta(carta);
        carta.classList.remove("encontrada");
    });

    await new Promise(resolve => setTimeout(resolve, 580));

    const duracao = movimentoReduzido ? 1 : 700;

    // Centro da tela
    const centroX = window.innerWidth / 2;
    const centroY = window.innerHeight / 2;

    // 1. Recolher todas as cartas
    const recolhimento = cartas.map(carta => {

        const rect = carta.getBoundingClientRect();

        const deslocamentoX =
            centroX - (rect.left + rect.width / 2);

        const deslocamentoY =
            centroY - (rect.top + rect.height / 2);

        return animar(
            carta,
            [
                {
                    transform: "translate(0, 0) scale(1)"
                },
                {
                    transform: `
                        translate(
                            ${deslocamentoX}px,
                            ${deslocamentoY}px
                        )
                        scale(0.82)
                    `
                }
            ],
            {
                duration: duracao,
                easing: "cubic-bezier(.5,0,.2,1)",
                fill: "forwards"
            }
        );
    });

    await Promise.all(recolhimento);

    // 2. Esconder as cartas reais atrás do monte
    cartas.forEach(carta => {
        carta.style.visibility = "hidden";
    });

    // Criar monte visual
    const tamanho = cartas[0].offsetWidth;

    const monte = criarMonte(
        centroX - tamanho / 2,
        centroY - tamanho / 2,
        tamanho
    );

    mensagem.textContent = "Virando o baralho...";

    await new Promise(resolve => setTimeout(resolve, 200));

    // 3. Virar o monte
    if (!movimentoReduzido) {
        monte.classList.add("animar");
    }

    await new Promise(resolve =>
        setTimeout(resolve, movimentoReduzido ? 100 : 850)
    );

    // 4. Sortear novas posições
    const novasCartas = embaralhar(cartas);

    novasCartas.forEach(carta => {
        tabuleiro.appendChild(carta);
    });

    // Restaurar visibilidade e obter posições finais
    novasCartas.forEach(carta => {
        carta.style.visibility = "visible";
        carta.style.zIndex = "1";
    });

    // 5. Preparar cartas para sair do centro
    const distribuicao = novasCartas.map(carta => {

        const rect = carta.getBoundingClientRect();

        const deslocamentoX =
            centroX - (rect.left + rect.width / 2);

        const deslocamentoY =
            centroY - (rect.top + rect.height / 2);

        return {
            carta,
            deslocamentoX,
            deslocamentoY
        };
    });

    // 6. Remover monte e distribuir as cartas
    monte.remove();

    mensagem.textContent = "Distribuindo as cartas...";

    const distribuicoes = distribuicao.map(
        (item, index) => {

            item.carta.style.zIndex = String(100 + index);

            return animar(
                item.carta,
                [
                    {
                        transform: `
                            translate(
                                ${item.deslocamentoX}px,
                                ${item.deslocamentoY}px
                            )
                            scale(0.82)
                        `
                    },
                    {
                        transform: "translate(0, 0) scale(1)"
                    }
                ],
                {
                    duration: movimentoReduzido ? 1 : 650,
                    delay: movimentoReduzido ? 0 : index * 45,
                    easing: "cubic-bezier(.2,.8,.3,1)",
                    fill: "forwards"
                }
            );
        }
    );

    await Promise.all(distribuicoes);

    // 7. Finalizar
    novasCartas.forEach(carta => {
        carta.style.zIndex = "";
    });

    mensagem.textContent = "Encontre todos os pares!";

    bloqueado = false;
    embaralhando = false;

    botao.disabled = false;
}

// Botão de reiniciar
botao.addEventListener("click", reiniciarJogo);

// Iniciar jogo
criarTabuleiro();
