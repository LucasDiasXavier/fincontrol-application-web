import {
    carregarContasPagar,
    carregarTransacoes,
    salvarContasPagar
} from '../storage/storage.js';
import {
    adicionarTransacao,
    excluirTransacoesDaContaPagar
} from '../transactions/transactions.js';
import { formatarDataExibicao, formatarMoeda } from '../utils/formatters.js';
import { gerarId } from '../utils/helpers.js';
import { mostrarAviso } from '../utils/toast.js';

const DIAS_ALERTA_VENCIMENTO = 7;

function diferencaEmDias(dataISO) {
    const [ano, mes, dia] = dataISO.split('-').map(Number);
    const hoje = new Date();
    const vencimento = Date.UTC(ano, mes - 1, dia);
    const hojeUTC = Date.UTC(
        hoje.getFullYear(),
        hoje.getMonth(),
        hoje.getDate()
    );

    return Math.round((vencimento - hojeUTC) / 86400000);
}

function obterStatus(diasParaVencimento) {
    if (diasParaVencimento < 0) {
        const diasAtraso = Math.abs(diasParaVencimento);
        return 'Atrasada há ' + diasAtraso + (diasAtraso === 1 ? ' dia' : ' dias');
    }

    if (diasParaVencimento === 0) {
        return 'Vence hoje';
    }

    if (diasParaVencimento <= DIAS_ALERTA_VENCIMENTO) {
        return 'Vence em ' + diasParaVencimento + (diasParaVencimento === 1 ? ' dia' : ' dias');
    }

    return 'Pendente';
}

function confirmarAcao(titulo, mensagem, rotuloConfirmar, aoConfirmar) {
    const existente = document.getElementById('fc-confirm-payable-modal');

    if (existente) {
        existente.remove();
    }

    const modal = document.createElement('div');
    modal.id = 'fc-confirm-payable-modal';
    modal.className = 'fc-confirm-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');

    const backdrop = document.createElement('div');
    backdrop.className = 'fc-confirm-modal-backdrop';

    const conteudo = document.createElement('div');
    conteudo.className = 'fc-confirm-modal-content';

    const tituloElemento = document.createElement('h3');
    tituloElemento.id = 'fc-confirm-payable-title';
    tituloElemento.textContent = titulo;
    modal.setAttribute('aria-labelledby', tituloElemento.id);

    const mensagemElemento = document.createElement('p');
    mensagemElemento.textContent = mensagem;

    const acoes = document.createElement('div');
    acoes.className = 'fc-confirm-modal-actions';

    const cancelar = document.createElement('button');
    cancelar.type = 'button';
    cancelar.className = 'fc-btn-secondary';
    cancelar.textContent = 'Cancelar';

    const confirmar = document.createElement('button');
    confirmar.type = 'button';
    confirmar.className = 'fc-btn-primary';
    confirmar.textContent = rotuloConfirmar;

    conteudo.append(tituloElemento, mensagemElemento);
    acoes.append(cancelar, confirmar);
    conteudo.appendChild(acoes);
    modal.append(backdrop, conteudo);
    document.body.appendChild(modal);

    cancelar.addEventListener('click', function () {
        modal.remove();
    });

    backdrop.addEventListener('click', function () {
        modal.remove();
    });

    modal.addEventListener('keydown', function (evento) {
        if (evento.key === 'Escape') {
            modal.remove();
        }
    });

    confirmar.addEventListener('click', function () {
        modal.remove();
        aoConfirmar();
    });

    cancelar.focus();
}

function contaEstaPaga(conta, transacoes) {
    return (
        conta.pago === true ||
        transacoes.some(function (transacao) {
            return transacao.contaPagarId === conta.id;
        })
    );
}

function renderizarContas(contas, transacoes, aoExcluir, aoPagar) {
    const corpo = document.getElementById('fc-contas-table-body');
    const alerta = document.getElementById('fc-contas-alerta');
    const ordenadas = contas.slice().sort(function (a, b) {
        return a.vencimento.localeCompare(b.vencimento);
    });

    corpo.replaceChildren();

    if (ordenadas.length === 0) {
        const linhaVazia = document.createElement('tr');
        linhaVazia.className = 'fc-empty-row';

        const mensagem = document.createElement('td');
        mensagem.colSpan = 5;
        mensagem.textContent = 'Nenhuma conta a pagar cadastrada.';

        linhaVazia.appendChild(mensagem);
        corpo.appendChild(linhaVazia);
    } else {
        ordenadas.forEach(function (conta) {
            const diasParaVencimento = diferencaEmDias(conta.vencimento);
            const linha = document.createElement('tr');
            const descricao = document.createElement('td');
            const valor = document.createElement('td');
            const vencimento = document.createElement('td');
            const status = document.createElement('td');
            const acoes = document.createElement('td');
            const paga = contaEstaPaga(conta, transacoes);

            descricao.textContent = conta.descricao;
            valor.textContent =
                conta.valor === null
                    ? 'Não informado'
                    : formatarMoeda(conta.valor);
            vencimento.textContent = formatarDataExibicao(conta.vencimento);
            if (paga) {
                const statusPago = document.createElement('span');
                statusPago.className = 'fc-payable-paid';
                statusPago.textContent = 'Paga';

                const indicadorPago = document.createElement('span');
                indicadorPago.className = 'fc-payable-paid-indicator';
                indicadorPago.setAttribute('aria-hidden', 'true');
                indicadorPago.title = 'Pagamento realizado';
                indicadorPago.textContent = '✓';

                statusPago.appendChild(indicadorPago);
                status.appendChild(statusPago);
            } else {
                status.textContent = obterStatus(diasParaVencimento);
            }

            acoes.className = 'fc-payable-actions';

            if (!paga) {
                const botaoPagar = document.createElement('button');
                botaoPagar.type = 'button';
                botaoPagar.className = 'fc-btn-primary fc-pay-btn';
                botaoPagar.textContent = 'Pagar';
                botaoPagar.setAttribute(
                    'aria-label',
                    'Pagar conta ' + conta.descricao
                );

                if (conta.valor === null) {
                    botaoPagar.disabled = true;
                    botaoPagar.title = 'Esta conta não tem valor cadastrado.';
                } else {
                    botaoPagar.addEventListener('click', function () {
                        confirmarAcao(
                            'Confirmar pagamento?',
                            'Deseja efetuar o pagamento de ' +
                                conta.descricao +
                                ' no valor de ' +
                                formatarMoeda(conta.valor) +
                                '?',
                            'Pagar',
                            function () {
                                aoPagar(conta.id);
                            }
                        );
                    });
                }

                acoes.appendChild(botaoPagar);
            }

            const botaoExcluir = document.createElement('button');
            botaoExcluir.type = 'button';
            botaoExcluir.className = 'fc-delete-btn';
            botaoExcluir.setAttribute(
                'aria-label',
                'Excluir conta ' + conta.descricao
            );
            botaoExcluir.innerHTML =
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M3 6h18"/>' +
                '<path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/>' +
                '<path d="M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6"/>' +
                '</svg>';
            botaoExcluir.addEventListener('click', function () {
                confirmarAcao(
                    'Excluir conta a pagar?',
                    'Deseja realmente excluir ' + conta.descricao + '?',
                    'Excluir',
                    function () {
                        aoExcluir(conta.id);
                    }
                );
            });
            acoes.appendChild(botaoExcluir);

            linha.append(descricao, valor, vencimento, status, acoes);
            corpo.appendChild(linha);
        });
    }

    const contasEmAlerta = ordenadas.filter(function (conta) {
        return (
            !contaEstaPaga(conta, transacoes) &&
            diferencaEmDias(conta.vencimento) <= DIAS_ALERTA_VENCIMENTO
        );
    });

    alerta.hidden = contasEmAlerta.length === 0;

    if (contasEmAlerta.length > 0) {
        const descricoes = contasEmAlerta.map(function (conta) {
            return conta.descricao;
        });
        const quantidade = contasEmAlerta.length;
        alerta.textContent =
            'Atenção: ' +
            quantidade +
            (quantidade === 1
                ? ' conta está vencida ou vence nos próximos 7 dias: '
                : ' contas estão vencidas ou vencem nos próximos 7 dias: ') +
            descricoes.join(', ') +
            '.';
    }
}

export function iniciarContasPagar(aoAtualizarTransacoes) {
    const form = document.getElementById('fc-form-contas');

    if (!form) {
        return;
    }

    const inputDescricao = document.getElementById('fc-conta-descricao');
    const inputValor = document.getElementById('fc-conta-valor');
    const inputVencimento = document.getElementById('fc-conta-vencimento');
    let contas = carregarContasPagar();
    let transacoes = carregarTransacoes();

    function excluirConta(id) {
        const contaExcluida = contas.find(function (conta) {
            return conta.id === id;
        });

        if (!contaExcluida) {
            return;
        }

        const novasContas = contas.filter(function (conta) {
            return conta.id !== id;
        });

        if (novasContas.length === contas.length) {
            return;
        }

        if (!salvarContasPagar(novasContas)) {
            mostrarAviso('Não foi possível excluir a conta a pagar.', 'erro');
            return;
        }

        if (!excluirTransacoesDaContaPagar(contaExcluida)) {
            if (!salvarContasPagar(contas)) {
                console.error(
                    'Não foi possível restaurar a conta após falha ao excluir sua despesa.'
                );
                contas = novasContas;
                transacoes = carregarTransacoes();
                renderizarContas(contas, transacoes, excluirConta, pagarConta);

                if (typeof aoAtualizarTransacoes === 'function') {
                    aoAtualizarTransacoes();
                }

                mostrarAviso(
                    'A conta foi excluída, mas a despesa vinculada não pôde ser removida.',
                    'erro'
                );
                return;
            }

            mostrarAviso(
                'Não foi possível zerar a despesa da conta. A conta foi mantida.',
                'erro'
            );
            return;
        }

        contas = novasContas;
        transacoes = carregarTransacoes();
        renderizarContas(contas, transacoes, excluirConta, pagarConta);
        mostrarAviso('Conta a pagar excluída.', 'sucesso');
        if (typeof aoAtualizarTransacoes === 'function') {
            aoAtualizarTransacoes();
        }
    }

    function pagarConta(id) {
        const conta = contas.find(function (item) {
            return item.id === id;
        });

        if (!conta || contaEstaPaga(conta, transacoes)) {
            mostrarAviso('Esta conta já foi paga ou não está mais disponível.', 'erro');
            return;
        }

        transacoes = carregarTransacoes();
        if (contaEstaPaga(conta, transacoes)) {
            const contasAtualizadas = contas.map(function (item) {
                return item.id === conta.id
                    ? { ...item, pago: true }
                    : item;
            });
            const statusSalvo = salvarContasPagar(contasAtualizadas);

            contas = contasAtualizadas;
            renderizarContas(contas, transacoes, excluirConta, pagarConta);

            if (typeof aoAtualizarTransacoes === 'function') {
                aoAtualizarTransacoes();
            }

            mostrarAviso(
                statusSalvo
                    ? 'Esta conta já foi paga.'
                    : 'O pagamento consta no histórico, mas não foi possível atualizar o status da conta.',
                'erro'
            );
            return;
        }

        const saldoAtual = transacoes.reduce(function (saldo, transacao) {
            return saldo + (transacao.tipo === 'receita' ? transacao.valor : -transacao.valor);
        }, 0);

        if (!Number.isFinite(saldoAtual) || saldoAtual < conta.valor) {
            alert('Saldo insuficiente para efetuar o pagamento desta conta.');
            return;
        }

        const pagamentoRegistrado = adicionarTransacao({
            data: conta.vencimento,
            descricao: conta.descricao,
            tipo: 'despesa',
            valor: conta.valor,
            contaPagarId: conta.id
        });

        if (!pagamentoRegistrado) {
            return;
        }

        transacoes = carregarTransacoes();
        const contasAtualizadas = contas.map(function (item) {
            return item.id === conta.id
                ? { ...item, pago: true }
                : item;
        });
        const statusSalvo = salvarContasPagar(contasAtualizadas);

        contas = contasAtualizadas;
        renderizarContas(contas, transacoes, excluirConta, pagarConta);

        if (typeof aoAtualizarTransacoes === 'function') {
            aoAtualizarTransacoes();
        }

        mostrarAviso(
            statusSalvo
                ? 'Pagamento realizado com sucesso.'
                : 'Pagamento registrado, mas não foi possível atualizar o status da conta.',
            statusSalvo ? 'sucesso' : 'erro'
        );
    }

    renderizarContas(contas, transacoes, excluirConta, pagarConta);

    form.addEventListener('submit', function (evento) {
        evento.preventDefault();

        const descricao = inputDescricao.value.trim();
        const valor = Number(inputValor.value);
        const vencimento = inputVencimento.value;

        if (
            !descricao ||
            !Number.isFinite(valor) ||
            valor <= 0 ||
            !vencimento ||
            Number.isNaN(diferencaEmDias(vencimento))
        ) {
            mostrarAviso(
                'Informe a descrição, um valor válido e a data de vencimento.',
                'erro'
            );
            return;
        }

        const novaConta = {
            id: gerarId(),
            descricao,
            valor,
            vencimento
        };
        const novasContas = contas.concat(novaConta);

        if (!salvarContasPagar(novasContas)) {
            mostrarAviso('Não foi possível salvar a conta a pagar.', 'erro');
            return;
        }

        contas = novasContas;
        form.reset();
        renderizarContas(contas, transacoes, excluirConta, pagarConta);
        mostrarAviso('Conta a pagar salva com sucesso.', 'sucesso');
        if (typeof aoAtualizarTransacoes === 'function') {
            aoAtualizarTransacoes();
        }
    });
}
