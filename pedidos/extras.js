function extraLines(extras={}){
 return Object.entries(extras).filter(([,qty])=>qty>0).map(([name,qty])=>name+" × "+qty);
}
