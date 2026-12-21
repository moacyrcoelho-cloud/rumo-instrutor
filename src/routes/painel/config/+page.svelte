<script lang="ts">
	import { centsText, fixMoney, isAutoPackageName, packageName } from '#lib/money.ts';
	import { enhance } from '$app/forms';
	import { closeOnSave } from '#lib/forms.ts';
	import { page } from '$app/state';
	import { WEEKDAYS_LONG } from '#lib/dates.ts';
	import { buildTimes, endTime } from '#lib/slots.ts';
	import type { SubmitFunction } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i = $derived(data.inst);
	// Seção que está salvando agora, para o botão mostrar "Salvando…", e erro de rede por seção.
	let saving = $state<string | null>(null);
	let netError = $state<string | null>(null);
	let saved = $state<string | null>(null);
	let savedTimer: ReturnType<typeof setTimeout> | undefined;
	const keep: SubmitFunction = ({ action }) => {
		const section = action.search.slice(2);
		saving = section;
		netError = null;
		return async ({ result, update }) => {
			saving = null;
			if (result.type === 'error') {
				netError = section;
				return;
			}
			await update({ reset: false });
			if (result.type === 'success') {
				saved = section;
				clearTimeout(savedTimer);
				savedTimer = setTimeout(() => (saved = null), 2500);
			}
		};
	};
	const label = (section: string, text: string) => (saving === section ? 'Salvando…' : saved === section ? 'Salvo ✓' : text);
	let copied = $state(false);
	let fotoForm = $state<HTMLFormElement>();
	let fotoData = $state('');
	const initials = $derived(i.name.trim().split(/\s+/).filter((p, n, a) => n === 0 || n === a.length - 1).map((p) => p[0]?.toUpperCase()).join(''));
	/** Corta a foto no centro em 640x640 (dá para ampliar na página) e manda como JPEG leve. */
	async function pick(e: Event & { currentTarget: HTMLInputElement }) {
		const input = e.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		const img = await createImageBitmap(file);
		const side = Math.min(img.width, img.height);
		const c = document.createElement('canvas');
		c.width = c.height = 640;
		c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 640, 640);
		fotoData = c.toDataURL('image/jpeg', 0.8);
		await Promise.resolve();
		fotoForm?.requestSubmit();
		input.value = '';
	}
	const DAYS = [1, 2, 3, 4, 5, 6, 0];
	// svelte-ignore state_referenced_locally
	const RULES_SUGGESTION = 'Para desmarcar ou trocar o horário, avise com pelo menos 24 horas de antecedência. Falta sem aviso conta como aula dada. Atraso de mais de 15 minutos é descontado do tempo da aula.';
	let rules = $state(data.inst.rules ?? '');
	let dur = $state(data.inst.lesson_minutes || 50);
	// svelte-ignore state_referenced_locally
	let gap = $state(data.inst.gap_minutes ?? 10);
	let otherDur = $state(false);
	function pickDur(v: number) {
		otherDur = v === 0;
		if (v) dur = v;
	}
	function typeDur(v: string) {
		const n = Math.round(Number(v));
		if (n >= 20 && n <= 180) dur = n;
	}
	const DUR_OPTIONS = $derived([...new Set([30, 40, 45, 50, 60, 80, 90, 100, 120, ...(otherDur ? [] : [dur])])].sort((a, b) => a - b));
	const GAP_OPTIONS = $derived([...new Set([0, 5, 10, 15, 20, 30, gap])].sort((a, b) => a - b));
	const PERIODS = ['Manhã', 'Tarde', 'Noite'];
	let periods = $state([
		{ from: '07:00', to: '12:00' },
		{ from: '13:00', to: '18:00' },
		{ from: '', to: '' }
	]);
	let gridDays = $state<number[]>([1, 2, 3, 4, 5]);
	let gridDone = $state(false);
	// svelte-ignore state_referenced_locally
	let gridOpen = $state(!Object.keys(data.schedule).length);
	// Horários que a grade (períodos + duração + intervalo) gera
	const grid = $derived([...new Set(periods.flatMap((p) => buildTimes(p.from, p.to, dur, gap)))].sort());
	// svelte-ignore state_referenced_locally
	let sched = $state<Record<number, string[]>>(Object.fromEntries(DAYS.map((d) => [d, [...(data.schedule[String(d)] ?? [])]])));
	const hoursFor = (d: number) => [...new Set([...grid, ...sched[d]])].sort();
	function toggle(d: number, t: string, on: boolean) {
		sched[d] = on ? [...new Set([...sched[d], t])].sort() : sched[d].filter((x) => x !== t);
	}
	function useGrid() {
		for (const d of gridDays) sched[d] = [...grid];
		gridDone = true;
	}
	let extra = $state<Record<number, string>>({});
	function addTime(d: number) {
		const t = extra[d] ?? '';
		if (!/^\d{2}:\d{2}$/.test(t)) return;
		sched[d] = [...new Set([...sched[d], t])].sort();
		extra[d] = '';
	}
	function clearAll() {
		for (const d of DAYS) sched[d] = [];
		gridDone = false;
	}
	function copyMonday() {
		for (const d of [2, 3, 4, 5]) sched[d] = [...sched[1]];
	}
	const link = $derived(`${data.origin}/${i.slug}`);
	async function copy() {
		try {
			await navigator.clipboard.writeText(`Agende suas aulas de direção comigo: ${link}`);
			copied = true;
		} catch {
			copied = false;
		}
	}
	const msg = (s: string) => (form?.section === s ? form : null);
	const price = centsText;
	// Ao digitar o número de aulas, o nome do pacote acompanha, a não ser que o instrutor tenha escrito um nome próprio.
	function syncName(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const nome = input.form?.elements.namedItem('nome') as HTMLInputElement | null;
		const n = Math.round(Number(input.value));
		if (!nome || !isAutoPackageName(nome.value)) return;
		nome.value = n >= 1 && n <= 100 ? packageName(n) : '';
	}
</script>

<svelte:head><title>Meu link · Rumo Instrutor</title></svelte:head>

{#if data.novo}
	<h1>Vamos montar sua página</h1>
	<p>Preencha seus dados. Depois você cadastra a chave Pix, confere os preços e marca seus horários.</p>
{:else}
	<h1>Meu link</h1>
	{#if page.url.searchParams.has('bemvindo')}<p class="okmsg">Sua página está no ar! Agora cadastre sua chave Pix e marque seus horários logo abaixo.</p>{/if}
	<div class="card">
		<div class="pix" style="font-size:15px">{link}</div>
		<div class="row start" style="margin-top:8px">
			<button class="sm" type="button" onclick={copy}>{copied ? 'Copiado' : 'Copiar link com convite'}</button>
			<a class="sm" href="/{i.slug}" target="_blank" rel="noopener">Ver como o aluno vê</a>
			<a class="sm" href="/painel/espera">Lista de espera</a>
		</div>
		{#if data.qr}
			<details style="margin-top:8px">
				<summary>QR code para o carro ou cartão</summary>
				<div class="qr">
					<!-- svg gerado no servidor a partir do seu link -->
					{@html data.qr}
					<p class="mut">Quem apontar a câmera do celular cai direto na sua página. Imprima e cole no vidro do carro ou no seu cartão de visita.</p>
					<a class="sm" href="data:image/svg+xml;charset=utf-8,{encodeURIComponent(data.qr)}" download="qr-{i.slug}.svg">Baixar QR code</a>
				</div>
			</details>
		{/if}
	</div>
{/if}

<h2 id="perfil">Perfil</h2>
{#if !data.novo}
	<form class="foto" method="POST" action="?/foto" use:enhance={keep} bind:this={fotoForm}>
		{#if i.photo}<img src={i.photo} alt="Sua foto" width="72" height="72" />{:else}<div class="av" aria-hidden="true">{initials}</div>{/if}
		<div>
			<input id="foto-arq" type="file" accept="image/*" class="vh" onchange={pick} />
			<label class="sm" for="foto-arq" style="margin:0;display:inline-flex">{i.photo ? 'Trocar foto' : 'Pôr minha foto'}</label>
			<input type="hidden" name="foto" bind:value={fotoData} />
			{#if i.photo}<button class="sm" name="remover" value="1">Remover</button>{/if}
			<p class="mut" style="margin:4px 0 0">Uma foto sua de rosto, de preferência no carro. Aluno confia mais.</p>
			{#if msg('foto')?.error}<p class="err">{msg('foto')?.error}</p>{/if}
			{#if msg('foto')?.ok}<p class="okmsg">{msg('foto')?.ok}</p>{/if}
		</div>
	</form>
{/if}
<form method="POST" action="?/perfil" use:enhance={keep}>
	<label for="nome">Seu nome</label><input id="nome" name="nome" type="text" value={i.name} required />
	<label for="slug">Endereço da página</label>
	<input id="slug" name="slug" type="text" value={i.slug} placeholder="seu-nome" aria-describedby="slug-hint" />
	<div id="slug-hint" class="mut" style="word-break:break-all;margin-top:4px">Seu link: {page.url.host}/{i.slug || 'seu-nome'}</div>
	<label for="telefone">WhatsApp com DDD</label><input id="telefone" name="telefone" type="tel" value={i.phone} required />
	<div class="row" style="flex-wrap:nowrap;align-items:flex-end">
		<div style="flex:1"><label for="cidade">Cidade</label><input id="cidade" name="cidade" type="text" value={i.city} /></div>
		<div style="width:90px"><label for="uf">UF</label><select id="uf" name="uf"><option value=""></option>{#each data.ufs as u (u)}<option selected={u === i.state}>{u}</option>{/each}</select></div>
	</div>
	<label for="carro">Carro</label><input id="carro" name="carro" type="text" value={i.car} placeholder="Ex.: carro manual com duplo comando" />
	<div class="row" style="flex-wrap:nowrap;align-items:flex-end">
		<div style="flex:1"><label for="desde">Instrutor desde (ano)</label><input id="desde" name="desde" type="text" inputmode="numeric" maxlength="4" value={i.since_year ?? ''} placeholder="2022" /></div>
		<div style="flex:1"><label for="aprovados">Alunos aprovados</label><input id="aprovados" name="aprovados" type="text" inputmode="numeric" maxlength="6" value={i.approved ?? ''} placeholder="Ex.: 40" /></div>
	</div>
	<label for="credencial">Nº do credenciamento no Detran (opcional)</label><input id="credencial" name="credencial" type="text" maxlength="40" value={i.credential} />
	<label for="bio">Sobre você</label><textarea id="bio" name="bio" placeholder="Experiência, regiões que atende, ponto de encontro…">{i.bio}</textarea>
	<label for="combinados">Combinados com o aluno (opcional)</label>
	<textarea id="combinados" name="combinados" maxlength="400" bind:value={rules} placeholder="Regras de cancelamento, atraso e falta"></textarea>
	{#if !rules.trim()}<button type="button" class="sm" style="margin-top:6px" onclick={() => (rules = RULES_SUGGESTION)}>Usar texto sugerido</button>{/if}
	<p class="mut" style="margin:4px 0 0">Aparece na sua página e na hora do agendamento. Pelo link dele, o aluno só consegue desmarcar sozinho até 24 horas antes da aula.</p>
	<label class="chk"><input type="checkbox" name="aprendiz" checked={i.plan === 'aprendiz'} /> Ainda estou me credenciando como instrutor (grátis sem limite de alunos até o credenciamento sair)</label>
	{#if msg('perfil')?.error}<p class="err">{msg('perfil')?.error}</p>{/if}
	{#if msg('perfil')?.ok}<p class="okmsg">{msg('perfil')?.ok}</p>{/if}
	{#if netError === 'perfil'}<p class="err" role="alert">Não deu para salvar. Confira sua internet e tente de novo.</p>{/if}
	<button class="btn block" disabled={saving === 'perfil'}>{label('perfil', data.novo ? 'Criar minha página' : 'Salvar perfil')}</button>
</form>

{#if !data.novo}
	<h2 id="pix">Pagamento</h2>
	<p class="mut">O aluno paga direto nessa chave. O Rumo nunca recebe nem guarda o seu dinheiro.</p>
	<form method="POST" action="?/pix" use:enhance={keep}>
		<label for="chave">Chave (celular, e-mail, CPF, CNPJ ou aleatória)</label><input id="chave" name="chave" type="text" value={i.pix_key} required />
		<label for="titular">Nome do titular, como aparece no banco</label><input id="titular" name="titular" type="text" value={i.pix_name} placeholder={i.name} />
		<label for="cidade_pix">Cidade do titular</label><input id="cidade_pix" name="cidade_pix" type="text" value={i.pix_city} placeholder={i.city} />
		<label class="chk"><input type="checkbox" name="dinheiro" checked={i.accept_cash} /> Também aceito pagamento na hora da aula (Pix ou dinheiro)</label>
		<p class="mut" style="margin-top:0">Com isso ligado, o aluno escolhe entre pagar o Pix agora ou pagar no dia da aula, em Pix ou dinheiro. Quem escolhe pagar na aula não tem prazo de 2 horas, e você marca "Recebi" em Pagamentos.</p>
		{#if msg('pix')?.error}<p class="err">{msg('pix')?.error}</p>{/if}
		{#if msg('pix')?.ok}<p class="okmsg">{msg('pix')?.ok}</p>{/if}
		{#if netError === 'pix'}<p class="err" role="alert">Não deu para salvar. Confira sua internet e tente de novo.</p>{/if}
		<button class="btn block" disabled={saving === 'pix'}>{label('pix', 'Salvar pagamento')}</button>
	</form>

	<h2 id="pacotes">Pacotes e preços</h2>
	<p class="mut" style="margin-top:0">Digite só o número de aulas e o preço: o nome do pacote se monta sozinho (você pode trocar se quiser). Também não precisa escrever a duração: o aluno já vê "aulas de {dur} minutos" em cada pacote, conforme a duração que você escolheu nos horários.</p>
	{#if msg('pacotes')?.error}<p class="err">{msg('pacotes')?.error}</p>{/if}
	{#if msg('pacotes')?.ok}<p class="okmsg">{msg('pacotes')?.ok}</p>{/if}
	{#each data.packages as p (p.id)}
		<form class="card pk" method="POST" action="?/pacote" use:enhance={keep}>
			<input type="hidden" name="id" value={p.id} />
			{#if !p.active}<span class="tag off">escondido</span>{/if}
			<div class="g">
				<div><label for="a{p.id}">Aulas</label><input id="a{p.id}" name="aulas" type="number" min="1" max="100" value={p.lessons} oninput={syncName} /></div>
				<div><label for="n{p.id}">Nome</label><input id="n{p.id}" name="nome" type="text" value={p.name} placeholder={packageName(p.lessons)} /></div>
				<div><label for="p{p.id}">Preço (R$)</label><input id="p{p.id}" name="preco" type="text" inputmode="decimal" value={price(p.price_cents)} onblur={fixMoney} /></div>
			</div>
			<label for="d{p.id}">Observação (opcional)</label><input id="d{p.id}" name="descricao" type="text" value={p.description} placeholder="Ex.: inclui aula de baliza" />
			<div class="row start" style="margin-top:8px"><button class="sm">Salvar</button>{#if p.active}<button class="sm" name="remover" value="1">Esconder</button>{/if}</div>
		</form>
	{/each}
	<details>
		<summary>Novo pacote</summary>
		<form class="card pk" method="POST" action="?/pacote" use:enhance={closeOnSave}>
			<div class="g">
				<div><label for="na">Aulas</label><input id="na" name="aulas" type="number" min="1" max="100" required oninput={syncName} /></div>
				<div><label for="nn">Nome (o site preenche)</label><input id="nn" name="nome" type="text" placeholder="Digite o número de aulas" /></div>
				<div><label for="np">Preço (R$)</label><input id="np" name="preco" type="text" inputmode="decimal" placeholder="90,00" required onblur={fixMoney} /></div>
			</div>
			<label for="nd">Observação (opcional)</label><input id="nd" name="descricao" type="text" placeholder="Ex.: inclui aula de baliza" />
			<button class="btn block">Adicionar</button>
		</form>
	</details>

	<h2 id="horarios">Horários de aula</h2>
	<form method="POST" action="?/horarios" use:enhance={keep}>
		<div class="two">
			<div>
				<label for="duracao">Duração da aula</label>
				<input type="hidden" name="duracao" value={dur} />
				<select id="duracao" value={otherDur ? 0 : dur} onchange={(e) => pickDur(Number(e.currentTarget.value))}>
					{#each DUR_OPTIONS as m (m)}<option value={m}>{m} min</option>{/each}
					<option value={0}>Outro tempo…</option>
				</select>
				{#if otherDur}
					<label for="duracao_outra" style="margin-top:8px">Quantos minutos?</label>
					<input id="duracao_outra" type="number" inputmode="numeric" min="20" max="180" step="5" value={dur} oninput={(e) => typeDur(e.currentTarget.value)} />
					<p class="mut" style="margin:4px 0 0">De 20 a 180 minutos.</p>
				{/if}
			</div>
			<div>
				<label for="intervalo">Intervalo entre aulas</label>
				<select id="intervalo" name="intervalo" bind:value={gap}>
					{#each GAP_OPTIONS as m (m)}<option value={m}>{m ? `${m} min` : 'sem intervalo'}</option>{/each}
				</select>
			</div>
		</div>

		<details class="card grid" bind:open={gridOpen}>
			<summary><b>Montar a grade automaticamente</b></summary>
			<p class="mut">Diga quando cada período começa e termina. O app calcula os horários com a duração e o intervalo acima.</p>
			{#each periods as p, n (n)}
				<div class="per">
					<b>{PERIODS[n]}</b>
					<span>das</span><input type="time" aria-label="{PERIODS[n]}: começa" bind:value={p.from} />
					<span>às</span><input type="time" aria-label="{PERIODS[n]}: termina" bind:value={p.to} />
				</div>
			{/each}
			<p class="mut">
				{#if grid.length}Fica assim: {grid.map((t) => `${t}–${endTime(t, dur)}`).join(' · ')}{:else}Nenhum horário cabe nesses períodos.{/if}
			</p>
			<div class="wd">
				{#each DAYS as d (d)}
					<label><input type="checkbox" value={d} bind:group={gridDays} /><span>{WEEKDAYS_LONG[d].slice(0, 3)}</span></label>
				{/each}
			</div>
			<button type="button" class="btn alt block" disabled={!grid.length || !gridDays.length} onclick={useGrid}>Usar estes horários nos dias marcados</button>
			{#if gridDone}<p class="okmsg" role="status">Pronto. Confira abaixo, ajuste o que quiser e toque em Salvar horários.</p>{/if}
		</details>

		<p class="mut">Toque nos horários em que cada aula começa. Dia sem nada marcado fica fechado.</p>
		{#if DAYS.some((d) => sched[d].length)}
			<button type="button" class="sm" style="margin-bottom:10px" onclick={clearAll}>Limpar todos os dias</button>
		{/if}
		{#each DAYS as d (d)}
			<fieldset class="day">
				<legend>{WEEKDAYS_LONG[d]} <span class="mut">{sched[d].length ? `${sched[d].length} horário(s)` : 'fechado'}</span></legend>
				<div class="hrs">
					{#each hoursFor(d) as t (t)}
						<label><input type="checkbox" name="d{d}" value={t} checked={sched[d].includes(t)} onchange={(e) => toggle(d, t, e.currentTarget.checked)} /><span>{t}<small>até {endTime(t, dur)}</small></span></label>
					{/each}
				</div>
				<div class="add">
					<input type="time" aria-label="Outro horário de {WEEKDAYS_LONG[d]}" bind:value={extra[d]} />
					<button type="button" class="sm" onclick={() => addTime(d)}>Adicionar horário</button>
					{#if sched[d].length}<button type="button" class="sm" onclick={() => (sched[d] = [])}>Limpar</button>{/if}
				</div>
				{#if d === 1}
					<button type="button" class="sm" onclick={copyMonday}>Repetir os horários de segunda de terça a sexta</button>
				{/if}
			</fieldset>
		{/each}
		{#if msg('horarios')?.error}<p class="err">{msg('horarios')?.error}</p>{/if}
		{#if msg('horarios')?.ok}<p class="okmsg" role="status">{msg('horarios')?.ok}</p>{/if}
		{#if netError === 'horarios'}<p class="err" role="alert">Não deu para salvar. Confira sua internet e tente de novo.</p>{/if}
		<button class="btn block" disabled={saving === 'horarios'}>{label('horarios', 'Salvar horários')}</button>
	</form>
{/if}

<style>
	.g { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; }
	.pk label { margin-top: 6px; }
	.foto { display: flex; gap: 14px; align-items: center; margin-bottom: 6px; }
	.foto img { border-radius: 50%; object-fit: cover; flex: none; }
	.vh:focus-visible + label { outline: 2px solid var(--y); outline-offset: 2px; }
	.vh { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }
	.qr :global(svg) { width: 200px; height: 200px; display: block; background: #fff; border-radius: 10px; }
	.day { border: 1px solid var(--line); border-radius: 14px; background: var(--card); padding: 10px 12px 12px; margin: 0 0 10px; }
	.day legend { font-weight: 700; padding: 0 4px; }
	.hrs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 4px 0 8px; }
	@media (min-width: 600px) { .hrs { grid-template-columns: repeat(8, 1fr); } }
	.hrs label { margin: 0; position: relative; }
	.hrs input { position: absolute; opacity: 0; pointer-events: none; }
	.hrs span { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 46px; line-height: 1.15; border: 1px solid var(--line); border-radius: 10px; font-weight: 600; font-variant-numeric: tabular-nums; cursor: pointer; background: var(--bg); }
	.hrs input:checked + span { background: var(--ink); color: var(--bg); border-color: var(--ink); }
	.hrs small { font-size: 11px; font-weight: 500; opacity: 0.75; }
	.two { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
	.grid { margin: 12px 0; }
	.grid summary { cursor: pointer; }
	.per { display: grid; grid-template-columns: 60px auto 1fr auto 1fr; align-items: center; gap: 6px; margin: 8px 0; }
	.per input, .add input { min-height: 40px; border: 1px solid var(--line); border-radius: 10px; padding: 0 8px; background: var(--bg); color: var(--ink); font: inherit; font-size: 16px; min-width: 0; }
	.wd { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 10px; }
	.wd label { margin: 0; position: relative; }
	.wd input { position: absolute; opacity: 0; pointer-events: none; }
	.wd span { display: inline-flex; align-items: center; min-height: 36px; padding: 0 12px; border: 1px solid var(--line); border-radius: 99px; font-weight: 600; cursor: pointer; }
	.wd input:checked + span { background: var(--ink); color: var(--bg); border-color: var(--ink); }
	.wd input:focus-visible + span { outline: 2px solid var(--y); outline-offset: 2px; }
	.add { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 8px; }
	.hrs input:focus-visible + span { outline: 2px solid var(--y); outline-offset: 2px; }
	@media (max-width: 480px) { .g { grid-template-columns: 1fr 1fr; } .g > :first-child { grid-column: 1 / -1; } }
</style>
