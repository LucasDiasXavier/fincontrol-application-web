import {
    carregarTransacoes,
    salvarTransacoes
} from '../storage/storage.js';

import { mostrarAviso } from '../utils/toast.js';


let transacoes = carregarTransacoes();


export function adicionarTransacao(dados) {

    console.log('1. adicionarTransacao foi chamada');

    const saldoAtual = transacoes.reduce(
        function (acc, t) {
            return acc + (t.tipo === 'receita' ? t.valor : -t.valor);
        },
        0
    );

    if (dados.tipo === 'despesa' && saldoAtual < dados.valor) {
        mostrarAviso(
            'Saldo insuficiente para esse lançamento de despesa.',
            'erro'
        );
        alert('saldo insulficiente');
        return false;
    }

    const novaTransacao = {
        id: Date.now(),
        ...dados
    };

    console.log('2. Nova transação:', novaTransacao);


    transacoes.push(novaTransacao);

    console.log('3. Lista:', transacoes);


    const salvou = salvarTransacoes(transacoes);

    console.log('4. Resultado do salvamento:', salvou);


    if (salvou) {

        mostrarAviso(
            'Lançamento salvo com sucesso.',
            'sucesso'
        );

        return true;

    }


    mostrarAviso(
        'Não foi possível salvar o lançamento.',
        'erro'
    );

    return false;
}


export function excluirTransacao(id) {

    transacoes =
        transacoes.filter(
            function (t) {

                return t.id !== id;

            }
        );


    const salvou =
        salvarTransacoes(transacoes);


    if (salvou) {

        mostrarAviso(
            'Lançamento excluído.',
            'sucesso'
        );

        return true;

    }


    mostrarAviso(
        'Não foi possível excluir o lançamento.',
        'erro'
    );

    return false;
}

export function excluirTransacoesDaContaPagar(conta) {
    const transacoesOriginais = transacoes;
    const pagamentosLegados = transacoes.filter(function (transacao) {
        return (
            conta.pago === true &&
            Number.isFinite(conta.valor) &&
            conta.valor > 0 &&
            (transacao.contaPagarId === undefined ||
                transacao.contaPagarId === null) &&
            transacao.tipo === 'despesa' &&
            transacao.descricao === conta.descricao &&
            Number(transacao.valor) === conta.valor &&
            transacao.data === conta.vencimento
        );
    });
    const possuiVinculoDireto = transacoes.some(function (transacao) {
        return (
            transacao.contaPagarId !== undefined &&
            String(transacao.contaPagarId) === String(conta.id)
        );
    });

    if (
        conta.pago === true &&
        !possuiVinculoDireto &&
        pagamentosLegados.length > 1
    ) {
        return false;
    }

    const pagamentoLegado =
        pagamentosLegados.length === 1 ? pagamentosLegados[0] : null;
    const transacoesAtualizadas = transacoes.filter(function (transacao) {
        const vinculadaPeloId =
            transacao.contaPagarId !== undefined &&
            String(transacao.contaPagarId) === String(conta.id);

        return !vinculadaPeloId && transacao !== pagamentoLegado;
    });

    if (transacoesAtualizadas.length === transacoes.length) {
        return true;
    }

    transacoes = transacoesAtualizadas;

    if (salvarTransacoes(transacoes)) {
        return true;
    }

    transacoes = transacoesOriginais;
    return false;
}