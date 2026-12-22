import { renderizarCards } from './card.js';
import { renderizarTabela } from './table.js';
import { renderizarGrafico } from './chart.js';

export function renderizarTudo(transacoes, aoMudarComSucesso, contasPendentes = []) {
    const contasJaRegistradas = new Set(
        transacoes
            .filter(function (transacao) {
                return transacao.contaPagarId !== undefined;
            })
            .map(function (transacao) {
                return transacao.contaPagarId;
            })
    );
    const despesasPendentes = contasPendentes
        .filter(function (conta) {
            return (
                conta.pago !== true &&
                !contasJaRegistradas.has(conta.id) &&
                Number.isFinite(conta.valor) &&
                conta.valor > 0
            );
        })
        .map(function (conta) {
            return {
                data: conta.vencimento,
                descricao: conta.descricao,
                tipo: 'despesa',
                valor: conta.valor
            };
        });

    renderizarCards(transacoes, despesasPendentes);
    renderizarTabela(
        transacoes.filter(function (transacao) {
            return transacao.contaPagarId === undefined;
        }),
        aoMudarComSucesso
    );
    renderizarGrafico(transacoes.concat(despesasPendentes));
}