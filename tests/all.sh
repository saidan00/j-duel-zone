#!/bin/sh
# Chạy đủ 15 kịch bản so hình, chia ba nhóm song song, chừng một phút rưỡi: sh tests/all.sh [thư mục bản dựng]
# Không đưa thư mục thì tự dựng src/ trước
B=${1:-tests/.out/build}; [ -n "$1" ] || npx vite build --mode test --outDir $B --emptyOutDir --logLevel error || exit 1
mkdir -p tests/.out/log; L=tests/.out/log
g(){ n=$1; shift; node tests/compare.mjs --lanes=1 --b=$B "$@" > $L/$n.txt 2>&1 & eval "$n=\$!"; }
g a duel fin-none fin-rush fin-kame fin-blaze; g b fin-punch fin-orbital fin-inferno fin-purple; g c fin-palms fin-serpent fin-spear stance
r=0; wait $a || r=1; wait $b || r=1; wait $c || r=1; cut -c1-500 $L/a.txt $L/b.txt $L/c.txt; [ $r = 0 ] && echo "ĐẠT CẢ 15" || echo "CÓ KỊCH BẢN HỎNG"; exit $r
