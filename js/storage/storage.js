const STORAGE_KEY = 'fincontrol-transacoes';
const PAYABLES_STORAGE_KEY = 'fincontrol-contas-pagar';


function storageDisponivel() {

    try {

        const chaveTeste = '__fincontrol_storage_test__';
        localStorage.setItem(chaveTeste, chaveTeste);
        localStorage.removeItem(chaveTeste);

        return true;

    } catch (erro) {

        console.warn(
            'LocalStorage indisponível no navegador:',
            erro
        );

        return false;
    }
}


function normalizarListaTransacoes(lista) {

    if (!Array.isArray(lista)) {
        return [];
    }

    return lista.filter(
        function (transacao) {
            return transacao && typeof transacao === 'object';
        }
    );
}

function contaPagarValida(conta) {
    if (
        !conta ||
        typeof conta !== 'object' ||
        Array.isArray(conta) ||
        !Number.isSafeInteger(conta.id) ||
        typeof conta.descricao !== 'string' ||
        !conta.descricao.trim() ||
        typeof conta.vencimento !== 'string' ||
        (conta.pago !== undefined && typeof conta.pago !== 'boolean') ||
        (conta.valor !== undefined &&
            conta.valor !== null &&
            (typeof conta.valor !== 'number' ||
                !Number.isFinite(conta.valor) ||
                conta.valor <= 0))
    ) {
        return false;
    }

    const dataVencimento = new Date(conta.vencimento + 'T00:00:00.000Z');

    return (
        /^\d{4}-\d{2}-\d{2}$/.test(conta.vencimento) &&
        !Number.isNaN(dataVencimento.getTime()) &&
        dataVencimento.toISOString().slice(0, 10) === conta.vencimento
    );
}

function normalizarListaContasPagar(lista) {
    if (!Array.isArray(lista)) {
        return [];
    }

    return lista
        .filter(contaPagarValida)
        .map(function (conta) {
            return {
                id: conta.id,
                descricao: conta.descricao.trim(),
                valor: conta.valor ?? null,
                pago: conta.pago === true,
                vencimento: conta.vencimento
            };
        });
}


export function carregarTransacoes() {

    if (!storageDisponivel()) {
        return [];
    }

    try {

        const bruto = localStorage.getItem(STORAGE_KEY);


        if (bruto === null || bruto === '') {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify([])
            );

            return [];
        }


        const dados = JSON.parse(bruto);
        const listaNormalizada = normalizarListaTransacoes(dados);


        if (!Array.isArray(dados)) {

            console.warn(
                'Dados do LocalStorage em formato inválido. Reinicializando...'
            );

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify([])
            );

            return [];
        }


        if (listaNormalizada.length !== dados.length) {

            console.warn(
                'Algumas transações inválidas foram removidas do LocalStorage.'
            );

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(listaNormalizada)
            );
        }


        return listaNormalizada;

    } catch (erro) {

        console.error(
            'Erro ao carregar transações:',
            erro
        );

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify([])
        );

        return [];
    }
}


export function salvarTransacoes(lista) {

    if (!storageDisponivel()) {
        return false;
    }

    const listaNormalizada = normalizarListaTransacoes(lista);

    if (!Array.isArray(lista)) {

        console.error(
            'A lista de transações enviada para o LocalStorage é inválida.'
        );

        return false;
    }

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(listaNormalizada)
        );

        return true;

    } catch (erro) {

        console.error(
            'Erro ao salvar transações:',
            erro
        );

        return false;
    }
}

export function carregarContasPagar() {
    if (!storageDisponivel()) {
        return [];
    }

    try {
        const bruto = localStorage.getItem(PAYABLES_STORAGE_KEY);

        if (bruto === null || bruto === '') {
            localStorage.setItem(PAYABLES_STORAGE_KEY, JSON.stringify([]));
            return [];
        }

        const dados = JSON.parse(bruto);

        if (!Array.isArray(dados)) {
            console.warn('Dados de contas a pagar em formato inválido.');
            return [];
        }

        const contasNormalizadas = normalizarListaContasPagar(dados);

        if (contasNormalizadas.length !== dados.length) {
            console.warn('Contas a pagar inválidas foram removidas do LocalStorage.');
            localStorage.setItem(
                PAYABLES_STORAGE_KEY,
                JSON.stringify(contasNormalizadas)
            );
        }

        return contasNormalizadas;
    } catch (erro) {
        console.error('Erro ao carregar contas a pagar:', erro);
        return [];
    }
}

export function salvarContasPagar(lista) {
    if (!storageDisponivel()) {
        return false;
    }

    if (
        !Array.isArray(lista) ||
        lista.some(function (conta) {
            return !contaPagarValida(conta);
        })
    ) {
        console.error('A lista de contas a pagar enviada para o LocalStorage é inválida.');
        return false;
    }

    try {
        localStorage.setItem(
            PAYABLES_STORAGE_KEY,
            JSON.stringify(normalizarListaContasPagar(lista))
        );
        return true;
    } catch (erro) {
        console.error('Erro ao salvar contas a pagar:', erro);
        return false;
    }
}