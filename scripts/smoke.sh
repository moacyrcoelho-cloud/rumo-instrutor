#!/bin/bash
# Teste de ponta a ponta contra o servidor local (npm run dev). Cria dados de exemplo.
B=http://localhost:5173; J=/tmp/jar; rm -f $J
c() { curl -s -H "Origin: $B" -H "Accept: text/html" -b $J -c $J "$@"; }
txt() { sed 's/\xc2\xa0/ /g; s/<[^>]*>/ /g' | tr -s ' \n' ' '; }
R=$(curl -s -H "Origin: $B" -b $J -c $J -X POST -d "email=carla@exemplo.com" "$B/entrar?/enviar"); CODE=$(echo "$R" | grep -oE '\\"[0-9]{6}\\"' | tr -dc 0-9); echo "code=$CODE"
c -o /dev/null -w "verify %{http_code} -> %{redirect_url}\n" -X POST -d "email=carla@exemplo.com&codigo=$CODE" "$B/entrar?/verificar"
c -o /dev/null -w "perfil %{http_code} -> %{redirect_url}\n" -X POST --data-urlencode "nome=Carla Mendes" -d "slug=&telefone=47998124410&cidade=Joinville&uf=SC&carro=Onix&bio=" "$B/painel/config?/perfil"
c -X POST --data-urlencode "chave=(47) 99812-4410" --data-urlencode "titular=Carla Mendes" -d "cidade_pix=Joinville" "$B/painel/config?/pix" | txt | grep -oE "Chave Pix salva" | head -1
echo "--- sem horários: ninguém agenda"; PK0=$(c $B/carla-mendes | grep -oE 'agendar\?p=[a-f0-9-]+' | head -1 | cut -d= -f2); c "$B/carla-mendes/agendar?p=$PK0" | txt | grep -oE "Não há horários livres" | head -1
H=""; for d in 1 2 3 4 5; do for t in 07:00 08:00 09:00 10:00 14:00 15:00 16:00 17:00; do H="$H&d$d=$t"; done; done; for t in 08:00 09:00 10:00 11:00; do H="$H&d6=$t"; done
c -X POST -d "${H#&}" "$B/painel/config?/horarios" | txt | grep -oE "Horários salvos" | head -1
echo "--- página pública"; c $B/carla-mendes | txt | grep -oE "Pacote 5 aulas[^R]*R\\$ [0-9.,]+" | head -2
PKG=$(c $B/carla-mendes | grep -oE 'agendar\?p=[a-f0-9-]+' | sed -n 2p | cut -d= -f2); echo "pkg=$PKG"
AG=$(c "$B/carla-mendes/agendar?p=$PKG"); SL=($(echo "$AG" | grep -oE 'type="checkbox" value="[0-9-]+ [0-9:]+"' | grep -oE '[0-9]{4}-[0-9-]+ [0-9:]+' | tr ' ' '_')); DAY=${SL[0]%_*}; HR=${SL[0]#*_}; echo "day=$DAY hr=$HR (3 aulas: ${SL[0]} ${SL[1]} ${SL[2]})"
rm -f /tmp/jar2; c2() { curl -s -H "Origin: $B" -H "Accept: text/html" -b /tmp/jar2 -c /tmp/jar2 "$@"; }
LOC=$(c2 -o /dev/null -w "%{redirect_url}" -X POST --data-urlencode "nome=Lucas Pereira" --data-urlencode "telefone=(47) 99130-2271" -d "ladv=on&resp_nome=Ana Pereira&resp_telefone=47988001122&pacote=$PKG" --data-urlencode "aula=${SL[0]/_/ }" --data-urlencode "aula=${SL[1]/_/ }" --data-urlencode "aula=${SL[2]/_/ }" "$B/carla-mendes/agendar"); echo "booking -> $LOC"
P=$(c2 "$LOC"); echo "$P" | grep -oE '00020126[^<]+' | head -1; echo "$P" | grep -c "<svg"
echo "--- mesmo horário de novo"; c2 -X POST --data-urlencode "nome=Outro Aluno" -d "telefone=47999990000&data=$DAY&hora=$HR&pacote=$PKG" "$B/carla-mendes/agendar" | txt | grep -oE "acabou de ser ocupado" | head -1
echo "--- aluno não marca mais aulas antes do Pix confirmado"; AL0=$(echo "$P" | grep -oE '/a/[A-Za-z0-9_-]+' | head -1); c2 $B$AL0 | txt | grep -oE "assim que Carla confirmar o seu pagamento" | head -1
echo "--- telefone de aluno que já existe"; rm -f /tmp/jar4; S4=$(curl -s "$B/carla-mendes/agendar?p=$PKG" | grep -oE 'type="checkbox" value="[0-9-]+ [0-9:]+"' | head -1 | grep -oE '[0-9]{4}-[0-9-]+ [0-9:]+'); D4=${S4% *}; H4=${S4#* }
L4=$(curl -s -H "Origin: $B" -H "Accept: text/html" -b /tmp/jar4 -c /tmp/jar4 -o /dev/null -w "%{redirect_url}" -X POST --data-urlencode "nome=Fulano Estranho" -d "telefone=47991302271&data=$D4&hora=$H4&pacote=$PKG" "$B/carla-mendes/agendar")
P4=$(curl -s "$L4"); echo "$P4" | grep -c "/a/" ; echo "$P4" | txt | grep -oE "Já é aluno de Carla" | head -1; c2 $B$AL0 | txt | grep -oE "Olá, [A-Za-zÀ-ú]+" | head -1
echo "--- 3 aulas marcadas na compra"; c $B/painel/agenda | txt | grep -oE "Lucas Pereira" | wc -l
echo "--- painel hoje"; c $B/painel | txt | grep -oE "A confirmar [0-9]+|Lucas Pereira" | head -3
echo "--- alunos"; SID=$(c $B/painel/alunos | grep -oE '/painel/alunos/[a-f0-9-]{36}' | head -1); echo $SID; c $B$SID | txt | grep -oE "Resumo da semana para Ana|saldo [0-9-]+" | head -3
echo "--- aluno link"; AL=$(echo "$P" | grep -oE '/a/[A-Za-z0-9_-]+' | head -1); c $B$AL | txt | grep -oE "Aulas no saldo [0-9]+|Olá, Lucas" | head -2
echo "--- confirmar pix"; PUR=$(c $B/painel | grep -oE 'name="compra" value="[a-f0-9-]+"' | head -1 | grep -oE '[a-f0-9-]{36}'); c -X POST -d "compra=$PUR" "$B/painel?/pago" | txt | grep -oE "Pagamento confirmado" | head -1
echo "--- espera + desmarcar + vaga"; c2 -X POST --data-urlencode "nome=Bia Souza" -d "telefone=47977776666&prefs=manha" "$B/carla-mendes/espera" | txt | grep -oE "Pronto!" | head -1
LID=$(c "$B/painel/agenda?s=$DAY" | grep -oE 'name="aula" value="[a-f0-9-]+"' | head -1 | grep -oE '[a-f0-9-]{36}'); c -X POST -d "aula=$LID" "$B/painel/agenda?/desmarcar" | txt | grep -oE "Aula desmarcada[^.]*" | head -1
OFF=$(c $B/painel | python3 -c "import sys,urllib.parse,re;t=urllib.parse.unquote(sys.stdin.read());m=re.search(r'/vaga/[A-Za-z0-9_-]+\?w=[a-f0-9-]+',t);print(m.group(0) if m else '')"); echo "offer=$OFF"
rm -f /tmp/jar3; curl -s -H "Origin: $B" -H "Accept: text/html" -b /tmp/jar3 -c /tmp/jar3 "$B$OFF" | txt | grep -oE "Quem tocar primeiro[^.]*" | head -1
W=${OFF#*w=}; T=${OFF%%\?*}
curl -s -H "Origin: $B" -H "Accept: text/html" -X POST -d "w=$W" "$B$T" | txt | grep -oE "A vaga é sua|mais rápido" | head -1
curl -s -H "Origin: $B" -H "Accept: text/html" -X POST -d "w=$W" "$B$T" | txt | grep -oE "A vaga é sua|mais rápido" | head -1
echo "--- financeiro"; c $B/painel/financeiro | txt | grep -oE "Recebido no mês R\\$ [0-9.,]+" | head -1
echo "--- auth guard"; curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" $B/painel; curl -s -o /dev/null -w "action sem login %{http_code}\n" -H "Origin: $B" -X POST -d "compra=$PUR" "$B/painel?/pago"
