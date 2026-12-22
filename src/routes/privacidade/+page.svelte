<script lang="ts">
	import LegalPage from '#lib/LegalPage.svelte';
	import LegalContact from '#lib/LegalContact.svelte';
</script>

<LegalPage title="Política de privacidade">
	<p>Esta política explica quais dados pessoais o Rumo Instrutor trata, para quê e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD).</p>

	<h2>1. Quem é o responsável</h2>
	<LegalContact />
	<p>Esse e-mail é o nosso canal para qualquer assunto sobre dados pessoais.</p>
	<p>Há dois papéis diferentes:</p>
	<ul>
		<li><b>Dados da conta do instrutor:</b> o Rumo Instrutor é o controlador.</li>
		<li><b>Dados dos alunos:</b> o controlador é o instrutor com quem o aluno marca aulas. O Rumo Instrutor é o operador: guarda e processa esses dados em nome do instrutor, só para o serviço funcionar.</li>
	</ul>

	<h2>2. Quais dados tratamos</h2>
	<h3>Do instrutor</h3>
	<ul>
		<li>E-mail, nome, telefone/WhatsApp, cidade e estado.</li>
		<li>Informações da página pública: foto, apresentação, carro, número de credenciamento, anos de experiência e número de alunos aprovados.</li>
		<li>Chave Pix e o nome e a cidade que aparecem no Pix.</li>
		<li>Pacotes, preços, horários, aulas, pagamentos confirmados, gastos lançados e anotações.</li>
		<li>No plano fundador: o depoimento que ele escrever e quantas aulas e alunos ele teve no app (só os números, para conferir o uso). O depoimento só é publicado com a autorização dele, que pode ser retirada quando quiser.</li>
	</ul>
	<h3>Do aluno e do responsável</h3>
	<ul>
		<li>Nome e WhatsApp do aluno; se ele já tem a LADV; o ponto de encontro para a aula, quando o aluno informa.</li>
		<li>Nome e WhatsApp do pai, mãe ou responsável, quando o aluno informa.</li>
		<li>Aulas marcadas, pacotes comprados, situação do pagamento, preferências da lista de espera, evolução em cada manobra e anotações das aulas.</li>
	</ul>
	<h3>Dados técnicos</h3>
	<ul>
		<li>Um cookie de sessão, usado só para manter o instrutor conectado ao painel, e um cookie que guarda o convite de fundador por até 1 dia, para quem entra por ele. Não usamos cookies de publicidade nem ferramentas de rastreamento.</li>
		<li>Nosso provedor de hospedagem registra dados técnicos de acesso, como endereço IP, data e hora, para segurança e pelo prazo que a lei exigir.</li>
	</ul>
	<p><b>Não recebemos o dinheiro das aulas</b> e não temos acesso à conta bancária de ninguém: o Pix vai direto do aluno para o instrutor. Não pedimos CPF, documento ou dados de cartão.</p>

	<h2>3. Para que usamos e com qual base legal</h2>
	<ul>
		<li><b>Fazer o serviço funcionar</b> (criar a conta, mostrar a página do instrutor, agendar aulas, gerar o Pix, montar mensagens e relatórios): execução de contrato e procedimentos preliminares, art. 7º, V, da LGPD.</li>
		<li><b>Mandar o código de acesso por e-mail e avisos importantes sobre a conta:</b> execução de contrato.</li>
		<li><b>Segurança, prevenção de fraude e melhoria do serviço:</b> legítimo interesse, art. 7º, IX.</li>
		<li><b>Cumprir obrigações legais</b> e atender pedidos de autoridades: art. 7º, II.</li>
	</ul>
	<p>Não vendemos dados pessoais e não os usamos para publicidade.</p>

	<h2>4. Com quem os dados são compartilhados</h2>
	<ul>
		<li><b>Com o instrutor:</b> os dados que o aluno informa ao agendar vão para o instrutor escolhido.</li>
		<li><b>Cloudflare:</b> hospedagem do site e do banco de dados.</li>
		<li><b>Resend:</b> envio dos e-mails ao instrutor (código de acesso e avisos de aula marcada ou desmarcada).</li>
		<li><b>Autoridades:</b> quando houver ordem judicial ou obrigação legal.</li>
	</ul>
	<p>Mensagens de WhatsApp são enviadas pelo próprio instrutor, do aparelho dele: o Rumo Instrutor só prepara o texto. Ao tocar em "pôr na agenda", o evento é criado na conta Google de quem tocou, segundo as regras do Google.</p>

	<h2>5. Dados fora do Brasil</h2>
	<p>Cloudflare e Resend podem guardar ou processar dados em servidores fora do Brasil, inclusive nos Estados Unidos. Essa transferência acontece só para prestar o serviço e segue o art. 33 da LGPD, com fornecedores que adotam medidas de segurança e proteção de dados.</p>

	<h2>6. Por quanto tempo guardamos</h2>
	<ul>
		<li>Dados do instrutor e dos alunos dele: enquanto a conta do instrutor existir.</li>
		<li>Quando o instrutor pede para encerrar a conta, apagamos os dados dela, incluindo os dos alunos, em até 30 dias, exceto o que a lei nos obrigue a guardar por mais tempo.</li>
		<li>Códigos de acesso vencem em 15 minutos e são guardados embaralhados (em hash), nunca em texto puro.</li>
	</ul>

	<h2>7. Seus direitos</h2>
	<p>Pela LGPD (art. 18), você pode pedir a qualquer momento:</p>
	<ul>
		<li>confirmação de que tratamos seus dados e acesso a eles;</li>
		<li>correção de dados incompletos, errados ou desatualizados;</li>
		<li>anonimização, bloqueio ou eliminação de dados desnecessários ou tratados em desacordo com a lei;</li>
		<li>portabilidade dos dados;</li>
		<li>eliminação dos dados, informação sobre com quem foram compartilhados e revisão de decisões automatizadas;</li>
		<li>revogação do consentimento, quando ele for a base do tratamento.</li>
	</ul>
	<p><b>Instrutor:</b> escreva para o e-mail de contato acima. <b>Aluno ou responsável:</b> você pode pedir diretamente ao seu instrutor, que é o responsável pelos seus dados, ou escrever para o nosso e-mail, que ajudamos a resolver junto com ele. Respondemos em até 15 dias.</p>
	<p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD), em <a href="https://www.gov.br/anpd" rel="noopener">gov.br/anpd</a>.</p>

	<h2>8. Segurança</h2>
	<p>Usamos conexão criptografada (HTTPS), acesso ao painel por código de uso único, links com códigos aleatórios difíceis de adivinhar e acesso restrito ao banco de dados. Nenhum sistema é 100% seguro: se acontecer um incidente que possa causar risco ou dano relevante, avisaremos as pessoas afetadas e a ANPD, como manda a lei.</p>
	<p>O link pessoal do aluno funciona como uma chave: quem tiver o link vê a página daquele aluno. Não compartilhe com quem não deve ver.</p>

	<h2>9. Idade</h2>
	<p>O serviço é feito para maiores de 18 anos. Se um responsável informar o próprio nome e WhatsApp, esses dados são usados só para enviar a ele o resumo da evolução das aulas.</p>

	<h2>10. Mudanças nesta política</h2>
	<p>Podemos atualizar esta política. A data no topo mostra a última versão, e mudanças importantes serão avisadas aos instrutores pelo e-mail da conta ou no painel.</p>
</LegalPage>
