import { formatarMoeda } from '../utils/formatters.js';
import { ANO_ATUAL } from '../utils/helpers.js';
import { processarDadosMensais, obterAnosDisponiveis } from './chartData.js';

const NOMES_MESES = [
    'Jan', 'Fev', 'Mar', 'Abr', 
    'Mai', 'Jun', 'Jul', 'Ago', 
    'Set', 'Out', 'Nov', 'Dez'
];

let anoSelecionado = ANO_ATUAL;
let instanciaGrafico = null;
let transacoesAtuais = [];

function criarSeletorAnos() {
    const select = document.getElementById('fc-ano-grafico');
    if (!select) return;

    const anosUnicos = obterAnosDisponiveis(transacoesAtuais);
    select.innerHTML = '';

    anosUnicos.forEach((ano) => {
        const option = document.createElement('option');
        option.value = ano;
        option.textContent = ano;
        if (ano === anoSelecionado) option.selected = true;
        select.appendChild(option);
    });

    select.onchange = () => {
        anoSelecionado = Number(select.value);
        atualizarGrafico();
    };
}

export function atualizarGrafico() {
    const { dadosReceitas, dadosDespesas } = processarDadosMensais(transacoesAtuais, anoSelecionado);

    if (instanciaGrafico) {
        instanciaGrafico.data.datasets[0].data = dadosReceitas;
        instanciaGrafico.data.datasets[1].data = dadosDespesas;
        instanciaGrafico.update();
        return;
    }

    const canvas = document.getElementById('fc-grafico-mensal');
    if (!canvas) return;

    instanciaGrafico = new Chart(canvas.getContext('2d'), {
        type: 'line',
        data: {
            labels: NOMES_MESES,
            datasets: [
                {
                    label: 'Receitas',
                    data: dadosReceitas,
                    borderColor: '#22d3ee',
                    backgroundColor: '#22d3ee',
                    borderWidth: 3,
                    borderCapStyle: 'round',
                    borderJoinStyle: 'round',
                    pointBackgroundColor: '#22d3ee',
                    pointBorderColor: '#e0fbff',
                    pointBorderWidth: 1.5,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHitRadius: 8,
                    cubicInterpolationMode: 'monotone',
                    tension: 0.4
                },
                {
                    label: 'Despesas',
                    data: dadosDespesas,
                    borderColor: '#fb4fa5',
                    backgroundColor: '#fb4fa5',
                    borderWidth: 3,
                    borderCapStyle: 'round',
                    borderJoinStyle: 'round',
                    pointBackgroundColor: '#fb4fa5',
                    pointBorderColor: '#ffe4f2',
                    pointBorderWidth: 1.5,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHitRadius: 8,
                    cubicInterpolationMode: 'monotone',
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: '#e2e8f0',
                        usePointStyle: true,
                        pointStyle: 'line',
                        boxWidth: 20
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 18, 32, 0.96)',
                    titleColor: '#f8fafc',
                    bodyColor: '#e2e8f0',
                    borderColor: 'rgba(148, 163, 184, 0.3)',
                    borderWidth: 1,
                    callbacks: {
                        label: (ctx) => `${ctx.dataset.label}: ${formatarMoeda(ctx.raw)}`
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(148, 163, 184, 0.12)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#aab4ca'
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: 'rgba(148, 163, 184, 0.16)',
                        drawBorder: false
                    },
                    ticks: {
                        color: '#aab4ca',
                        callback: (valor) => formatarMoeda(valor)
                    }
                }
            }
        }
    });
}

export function renderizarGrafico(transacoes) {
    transacoesAtuais = transacoes;
    criarSeletorAnos();
    atualizarGrafico();
}