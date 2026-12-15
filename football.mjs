const codes=['FL1','PL','PD','SA','BL1'];
export default async function(){
 const token=process.env.FOOTBALL_DATA_TOKEN;
 if(!token)return Response.json({error:'Clé API FOOTBALL_DATA_TOKEN non configurée.'},{status:503});
 const start=new Date();const end=new Date(start.getTime()+91*86400000);
 const date=d=>d.toISOString().slice(0,10);
 try{
  const url='https://api.football-data.org/v4/matches?competitions='+codes.join(',')+'&dateFrom='+date(start)+'&dateTo='+date(end);
  const r=await fetch(url,{headers:{'X-Auth-Token':token}});
  if(!r.ok)return Response.json({error:'API football-data.org : erreur HTTP '+r.status},{status:502});
  const body=await r.json();
  const matches=(body.matches||[]).filter(m=>codes.includes(m.competition?.code)&&['SCHEDULED','TIMED'].includes(m.status)).map(m=>({competition:m.competition.code,home:m.homeTeam?.name||'Équipe à confirmer',away:m.awayTeam?.name||'Équipe à confirmer',utcDate:m.utcDate}));
  return Response.json({matches},{headers:{'Cache-Control':'public, max-age=900, s-maxage=3600'}});
 }catch(e){return Response.json({error:'Impossible de joindre le fournisseur de données.'},{status:502})}
}
