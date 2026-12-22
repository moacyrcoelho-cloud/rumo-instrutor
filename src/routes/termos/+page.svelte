<script lang="ts">
	import LegalPage from '#lib/LegalPage.svelte';
	import LegalContact from '#lib/LegalContact.svelte';
	import { LEGAL } from '#lib/legal.ts';
</script>

<LegalPage title="Termos de uso">
	<p>Estes termos valem para quem usa o Rumo Instrutor: instrutores de trânsito que criam uma conta e alunos (ou responsáveis) que agendam aulas pela página de um instrutor. Ao usar o serviço, você concorda com eles. Leia também a <a href="/privacidade">Política de privacidade</a>.</p>

	<h2>1. Quem somos</h2>
	<LegalContact />

	<h2>2. O que é o Rumo Instrutor</h2>
	<p>É uma ferramenta online que ajuda o instrutor a mostrar seus preços e horários, receber agendamentos, gerar códigos Pix, preparar mensagens de WhatsApp e acompanhar a evolução dos alunos.</p>
	<p><b>O Rumo Instrutor é uma plataforma privada, sem vínculo com o Detran, a Senatran ou qualquer órgão de governo.</b> Não credenciamos, não fiscalizamos e não indicamos instrutores, não emitimos documentos de habilitação e não temos influência sobre exames ou processos nos órgãos de trânsito.</p>
	<p>As aulas não são dadas pelo Rumo Instrutor. Cada aula é um acordo direto entre o aluno e o instrutor.</p>

	<h2>3. Conta e acesso</h2>
	<ul>
		<li>Para criar uma conta é preciso ter 18 anos ou mais e um e-mail válido.</li>
		<li>O acesso é feito com um código enviado ao seu e-mail. Você é responsável por manter seu e-mail protegido e pelo que for feito na sua conta.</li>
		<li>O aluno não precisa de conta. Ele recebe um link pessoal; quem tiver esse link consegue ver a página do aluno, por isso ele não deve ser compartilhado com estranhos.</li>
	</ul>

	<h2>4. Responsabilidades do instrutor</h2>
	<ul>
		<li>Publicar informações verdadeiras: nome, foto, preços, horários, número de credenciamento, anos de experiência, alunos aprovados e demais dados da página. <b>O Rumo Instrutor não confere essas informações</b>; quem as publica responde por elas.</li>
		<li>Estar habilitado e autorizado a dar aulas conforme a legislação de trânsito, e cumprir as regras do Detran do seu estado.</li>
		<li>Cuidar dos dados dos seus alunos de acordo com a Lei Geral de Proteção de Dados (LGPD): usar esses dados só para as aulas e o relacionamento com o aluno, e atender aos pedidos dos alunos sobre os dados deles. Para os dados dos alunos, o instrutor é o controlador e o Rumo Instrutor atua como operador, tratando os dados em nome do instrutor.</li>
		<li>Mandar mensagens só para quem é seu aluno ou pediu contato, sem spam.</li>
		<li>Cuidar das suas obrigações fiscais e de emissão de recibo ou nota, quando exigidas.</li>
	</ul>

	<h2>5. Pagamentos das aulas</h2>
	<p>O código Pix é gerado com a chave do instrutor e o dinheiro vai direto para a conta dele. O Rumo Instrutor não recebe, não guarda e não repassa o valor das aulas, e não cobra comissão sobre elas. Reembolsos, remarcações, faltas e qualquer discordância sobre aulas ou pagamentos são resolvidos diretamente entre aluno e instrutor.</p>

	<h2>6. Planos e preço para o instrutor</h2>
	<ul>
		<li>Grátis para sempre com até 6 alunos ativos. Aluno ativo é quem teve ou tem aula marcada nos últimos 30 dias.</li>
		<li>A partir do 7º aluno ativo, R$ 29 por mês.</li>
		<li>Instrutor que ainda está se credenciando no Detran usa grátis, sem limite de alunos, durante o credenciamento.</li>
		<li><b>Plano fundador:</b> vale só para quem entrou por convite, em até 5 vagas. O fundador usa grátis e sem limite de alunos enquanto cumpre os combinados mostrados no convite: dar aulas a alunos de verdade pelo app, 30 dias de uso, uma conversa de feedback e um depoimento sincero. Cumpridos os quatro, o plano fica grátis enquanto o Rumo Instrutor existir. Ele é pessoal e não passa para outra pessoa. Se os combinados não forem cumpridos, a conta continua funcionando nas regras normais acima.</li>
		<li>Não há fidelidade nem multa: você pode parar de pagar quando quiser e voltar ao plano grátis.</li>
		<li>Vamos avisar com pelo menos 30 dias de antecedência antes de começar qualquer cobrança ou mudar o preço.</li>
	</ul>

	<h2>7. O que não é permitido</h2>
	<ul>
		<li>Usar o serviço para fraude, golpe ou qualquer atividade ilegal.</li>
		<li>Fingir ser outra pessoa ou se apresentar como instrutor sem ser.</li>
		<li>Publicar conteúdo ofensivo, discriminatório ou que viole direitos de outras pessoas.</li>
		<li>Tentar invadir, sobrecarregar ou copiar o sistema, ou acessar dados de outros usuários.</li>
	</ul>
	<p>Se isso acontecer, podemos suspender ou encerrar a conta, avisando sempre que possível.</p>

	<h2>8. Disponibilidade e limites de responsabilidade</h2>
	<p>Trabalhamos para manter o serviço no ar e funcionando, mas ele pode ter falhas, ficar fora do ar ou mudar. Recomendamos que o instrutor confira o próprio extrato bancário antes de confirmar um pagamento.</p>
	<p>Na medida permitida pela lei, o Rumo Instrutor não responde pelas aulas em si, por informações publicadas pelos instrutores, por acordos entre aluno e instrutor, nem por resultados em exames.</p>

	<h2>9. Conteúdo que você publica</h2>
	<p>O que o instrutor publica continua sendo dele. Ele nos autoriza a guardar e mostrar esse conteúdo apenas para fazer o serviço funcionar, por exemplo exibindo a foto e os preços na página dele.</p>

	<h2>10. Encerrar a conta</h2>
	<p>Para encerrar sua conta e apagar seus dados, escreva para o e-mail de contato acima. Explicamos o que acontece com os dados na <a href="/privacidade">Política de privacidade</a>.</p>

	<h2>11. Mudanças nestes termos</h2>
	<p>Podemos atualizar estes termos. Quando a mudança for importante, avisaremos os instrutores pelo e-mail da conta ou no painel antes de ela valer.</p>

	<h2>12. Lei e foro</h2>
	<p>Estes termos seguem as leis do Brasil. Fica eleito o foro da comarca de {#if LEGAL.foro}{LEGAL.foro}{:else}<span class="falta">cidade em atualização</span>{/if}, sem prejuízo do direito do consumidor de entrar com ação no foro do seu próprio domicílio.</p>
</LegalPage>
