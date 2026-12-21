<script lang="ts">
	const topics = [
		{
			t: 'Começar: deixar sua página pronta',
			s: [
				'Abra a aba "Meu link".',
				'Preencha o perfil: nome, WhatsApp, cidade, estado e carro. Ponha uma foto sua.',
				'Cadastre a chave Pix. É nela que o aluno paga, direto na sua conta.',
				'Confira os pacotes e os preços. Você pode criar, mudar ou esconder pacotes.',
				'Escolha a duração da aula e marque os horários em que você atende.',
				'Toque em "Ver como o aluno vê" para conferir e mande o seu link para os alunos.'
			]
		},
		{
			t: 'Montar meus horários',
			s: [
				'Em "Meu link", vá até "Horários de aula".',
				'Escolha a duração da aula e o intervalo entre aulas. Se a sua duração não está na lista, use "Outro tempo…".',
				'Abra a grade automática, marque os períodos e os dias, e toque em "Usar estes horários nos dias marcados". Vale horário quebrado, como 7:30.',
				'Para um horário diferente em um dia só, use "Adicionar horário" naquele dia.',
				'Toque em salvar. Só os horários marcados aparecem para o aluno.'
			]
		},
		{
			t: 'Como o aluno agenda',
			s: [
				'O aluno abre o seu link, escolhe um pacote e marca os dias e horários no calendário.',
				'Ele informa nome, WhatsApp e o ponto de encontro, e escolhe pagar por Pix ou na aula (se você aceitar).',
				'Você recebe um e-mail avisando, e o pedido aparece em "Hoje" e em "Pagamentos".',
				'Cada aluno ganha um link próprio, onde vê as aulas, marca as próximas e acompanha a evolução.'
			]
		},
		{
			t: 'Confirmar um pagamento',
			s: [
				'O sistema não enxerga a sua conta do banco. Quem confirma o Pix é você.',
				'Abra a aba "Pagamentos". Os pedidos esperando ficam em "A confirmar".',
				'Confira no app do banco se o Pix caiu e toque em confirmar.',
				'Se não recebeu, toque em "Não recebi". Os horários voltam a ficar livres.',
				'Pedido por Pix que não é pago nem avisado em 2 horas é cancelado sozinho.'
			]
		},
		{
			t: 'Desmarcar ou marcar uma aula',
			s: [
				'Na aba "Agenda" ou "Hoje", toque em "Desmarcar" na aula. Depois use o botão para avisar o aluno no WhatsApp.',
				'A aula desmarcada volta para o saldo do aluno.',
				'Para marcar uma aula por um aluno, abra a ficha dele na aba "Alunos" e use "Marcar aula".',
				'Para horário fixo, escolha em "Repetir" por quantas semanas a aula se repete. O app pula as datas ocupadas ou bloqueadas e avisa quais foram.',
				'O aluno consegue desmarcar sozinho, pelo link dele, até 24 horas antes da aula.'
			]
		},
		{
			t: 'Bloquear um dia ou um horário',
			s: [
				'Na aba "Agenda", toque em "Bloquear" no dia.',
				'Escolha "Bloquear o dia todo" ou só um horário.',
				'Bloquear não desmarca aulas que já estavam marcadas. Se for o caso, desmarque e avise o aluno.'
			]
		},
		{
			t: 'Aluno que falta ou não paga',
			s: [
				'Na aula, toque em "Faltou". A aula conta como dada.',
				'Para impedir novos agendamentos, abra a ficha do aluno e toque em "Bloquear aluno".',
				'Escreva as suas regras em "Combinados com o aluno", no perfil. Elas aparecem para o aluno antes de agendar.'
			]
		},
		{
			t: 'Aluno confirma a aula e avalia você',
			s: [
				'Depois de cada aula, o aluno vê no link dele o botão "Confirmar que fiz esta aula".',
				'Na ficha do aluno, a aula aparece como "feita, aluno confirmou". Isso evita discussão sobre aula dada.',
				'Se houver aula sem confirmação, a ficha mostra um atalho para pedir a confirmação no WhatsApp.',
				'Use "Pedir avaliação no CNH do Brasil" para pedir que o aluno dê uma nota a você no app do governo, onde novos alunos procuram instrutor.'
			]
		},
		{
			t: 'Lista de espera',
			s: [
				'Quando não há horário, o aluno pode entrar na lista de espera pela sua página.',
				'Quando uma aula é desmarcada, a vaga aparece em "Vagas abertas", na aba "Hoje".',
				'Toque em "Avisar" para mandar o link da vaga no WhatsApp. Quem tocar primeiro fica com o horário.'
			]
		},
		{
			t: 'Evolução do aluno e resumo para os pais',
			s: [
				'Abra a ficha do aluno na aba "Alunos".',
				'Marque as habilidades e escreva uma anotação em cada aula. O aluno vê pelo link dele.',
				'Use "Enviar evolução ao aluno" ou "Resumo da semana" para mandar pelo WhatsApp.'
			]
		},
		{
			t: 'Gastos e quanto sobrou no mês',
			s: [
				'Na aba "Pagamentos", toque em "Anotar gasto" e registre combustível, manutenção e outros.',
				'A tela mostra o que você recebeu, o que gastou e quanto sobrou no mês.'
			]
		},
		{
			t: 'O site pede código de novo quando entro',
			s: [
				'O acesso fica salvo por 60 dias no mesmo navegador. Se você tocar em "Sair", ele pede código de novo.',
				'Abra sempre pelo mesmo navegador (Safari ou Chrome). Link aberto dentro do WhatsApp ou de outro app conta como outro navegador.',
				'Dica: no navegador, use "Adicionar à Tela de Início" para ter um ícone do Rumo no celular.',
				'Se o código não chegar, olhe a caixa de spam.'
			]
		}
	];
</script>

<svelte:head><title>Ajuda · Rumo Instrutor</title></svelte:head>

<h1>Ajuda</h1>
<p class="mut">Toque em um assunto para ver o passo a passo.</p>

{#each topics as topic (topic.t)}
	<details class="help">
		<summary>{topic.t}</summary>
		<ol>
			{#each topic.s as step (step)}<li>{step}</li>{/each}
		</ol>
	</details>
{/each}

<p class="mut" style="margin-top:18px">Não achou a resposta ou encontrou um problema? Escreva para <a href="mailto:contato@rumoinstrutor.com.br">contato@rumoinstrutor.com.br</a>.</p>

<style>
	.help { margin: 0 0 6px; }
	.help :global(summary) { display: flex; width: 100%; }
	.help ol { margin: 6px 0 14px; padding-left: 22px; }
	.help li { margin: 6px 0; }
</style>
