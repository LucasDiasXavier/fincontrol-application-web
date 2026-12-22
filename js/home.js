import { iniciarFormularioNovoLancamento } from './modal/transactionmodal.js';
import { iniciarContasPagar } from './payables/payables.js';
import { carregarContasPagar, carregarTransacoes } from './storage/storage.js';
import { renderizarTudo } from './dashboard/dashboard.js';

function atualizarTela() {
    const transacoes = carregarTransacoes();
    const contasPagar = carregarContasPagar();
    renderizarTudo(transacoes, atualizarTela, contasPagar);
}

atualizarTela();
iniciarFormularioNovoLancamento(atualizarTela);
iniciarContasPagar(atualizarTela);