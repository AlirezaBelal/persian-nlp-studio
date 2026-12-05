export const legacyRoutes={
 analyzer:'analyze.html',compare:'compare.html',corpus:'corpus.html',
 hekasreh:'review.html',medicine:'generic.html',sentiment:'sentiment.html',
 poetry:'verse.html','tool-notice':'about.html',
 about:'about.html',privacy:'about.html',creator:'about.html',contact:'about.html'
};
if(location.pathname.endsWith('/tools.html')){
  location.replace(legacyRoutes[location.hash.slice(1)]||'corpus.html');
}
