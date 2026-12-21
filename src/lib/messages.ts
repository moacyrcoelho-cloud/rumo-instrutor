import { brl, fmtDay } from './dates';
import { firstName } from './whatsapp';

export const reminderText = (student: string, instructor: string, date: string, time: string) =>
	`Oi, ${firstName(student)}! Lembrete da sua aula de direção ${fmtDay(date)} às ${time}. Qualquer imprevisto, me avise. ${firstName(instructor)}`;

export const chargeText = (student: string, instructor: string, cents: number, pkg: string, link: string) =>
	`Oi, ${firstName(student)}! Seu pagamento de ${brl(cents)} (${pkg}) ainda está pendente. Você pode pagar pelo Pix neste link: ${link} Obrigado! ${firstName(instructor)}`;

export const offerText = (name: string, instructor: string, date: string, time: string, link: string) =>
	`Oi, ${firstName(name)}! Abriu uma vaga de aula ${fmtDay(date)} às ${time}. Quem tocar primeiro no link fica com ela: ${link} ${firstName(instructor)}`;

export const studentLinkText = (student: string, instructor: string, link: string) =>
	`Oi, ${firstName(student)}! Neste link você marca suas aulas e acompanha sua evolução: ${link} ${firstName(instructor)}`;

export const rateText = (student: string, instructor: string) =>
	`Oi, ${firstName(student)}! Se você está gostando das aulas, pode me avaliar no app CNH do Brasil? É só procurar meu nome lá e dar a sua nota. Isso ajuda outros alunos a me encontrarem. Obrigado! ${firstName(instructor)}`;

export const confirmText = (student: string, instructor: string, link: string) =>
	`Oi, ${firstName(student)}! Pode confirmar no seu link as aulas que já fizemos? É um toque em cada uma: ${link} ${firstName(instructor)}`;

export function reportText(student: string, instructor: string, readiness: number, weak: string[], link: string) {
	const tail = weak.length ? `Vamos reforçar: ${weak.join(', ')}.` : 'Você está pronto para marcar o exame prático!';
	return `Oi, ${firstName(student)}! Sua evolução até agora: ${readiness}% pronto para a prova. ${tail} Veja os detalhes: ${link} ${firstName(instructor)}`;
}

export function weeklyText(opts: {
	guardian: string;
	student: string;
	instructor: string;
	lessons: { date: string; time: string }[];
	readiness: number;
	weak: string[];
	left: number;
	next: { date: string; time: string } | null;
	link: string;
}) {
	const lines = [
		`Olá, ${firstName(opts.guardian)}! Resumo da semana de ${firstName(opts.student)} nas aulas de direção:`,
		opts.lessons.length
			? `• Aulas feitas: ${opts.lessons.length} (${opts.lessons.map((l) => fmtDay(l.date)).join('; ')})`
			: '• Nenhuma aula nesta semana',
		`• Pronto para a prova: ${opts.readiness}%`,
		opts.weak.length ? `• Pontos a treinar: ${opts.weak.slice(0, 4).join(', ')}` : '• Já domina todas as manobras',
		`• Aulas no saldo: ${opts.left}`,
		opts.next ? `• Próxima aula: ${fmtDay(opts.next.date)} às ${opts.next.time}` : '• Próxima aula: ainda não marcada',
		`Acompanhe por aqui: ${opts.link}`,
		firstName(opts.instructor)
	];
	return lines.join('\n');
}
