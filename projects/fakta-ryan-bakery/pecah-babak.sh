#!/bin/bash
# Pecahkan video siap kepada klip babak untuk Eyzii Edit (output: build/editor-ryan). Jalankan dari akar repo.
set -e
f=output/fakta-ryan-bakery/fakta-ryan-bakery.mp4; B=build/editor-ryan; mkdir -p $B
S=(0 115 182 267 354 459 602 693 794 876 909 1020 1110 1230)
N=(01-hook 02-nama 03-kargo 04-pandemik 05-kampung 06-bedak 07-idea 08-gol 09-tiktok 10-smart-woo 11-anugerah 12-pengikut 13-soalan)
for i in ${!N[@]}; do a=${S[$i]}; b=${S[$((i+1))]}; au="-an"
  [ $i = 9 ] && au="-af atrim=29.2:30.3,asetpts=PTS-STARTPTS -c:a aac -b:a 160k"
  ffmpeg -v error -y -i $f -vf "trim=start_frame=$a:end_frame=$b,setpts=PTS-STARTPTS" $au -c:v libx264 -crf 19 -g 15 -bf 0 -pix_fmt yuv420p -movflags +faststart $B/${N[$i]}.mp4
done
