import type { SubmitFunction } from '$app/forms';

/**
 * Para formulários de cadastro dentro de um <details> ("Novo pacote", "Anotar gasto"):
 * depois de salvar, limpa os campos e recolhe o formulário, para o item novo aparecer na lista.
 * Se der erro, o formulário continua aberto com o que foi digitado.
 */
export const closeOnSave: SubmitFunction = ({ formElement }) => {
	return async ({ result, update }) => {
		await update({ reset: result.type === 'success' });
		if (result.type === 'success') formElement.closest('details')?.removeAttribute('open');
	};
};
