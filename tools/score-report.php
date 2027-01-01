<?php
// Optional local-only JSON score report. Not a Cloudflare PHP endpoint.
if (PHP_SAPI !== 'cli' || $argc !== 2) {fwrite(STDERR,"Usage: php tools/score-report.php scores.json\n");exit(1);}
$raw=file_get_contents($argv[1]);$rows=json_decode($raw,true,32,JSON_THROW_ON_ERROR);
if(!is_array($rows)) {fwrite(STDERR,"Expected a JSON array\n");exit(2);}
$valid=[];foreach($rows as $r){if(!is_array($r)||!isset($r['score'],$r['level'])||!is_int($r['score'])||$r['score']<0||!is_int($r['level'])||$r['level']<0||$r['level']>2)continue;$valid[]=['score'=>$r['score'],'level'=>$r['level']];}
usort($valid,fn($a,$b)=>$b['score']<=>$a['score']);echo json_encode(array_slice($valid,0,20),JSON_PRETTY_PRINT)."\n";
