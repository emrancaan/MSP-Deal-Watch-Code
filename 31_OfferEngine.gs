/** MSP Deal Watch CRM — Sprint 3 */
function buildOfferRecommendation_(v,p){p=p||{};const h=v.suggestedOffer,c=p.sellerFinancePreferred?h*.55:h*.8,s=p.sellerFinancePreferred?h*.3:h*.1,e=p.earnOutPreferred?h*.15:h*.1;return{headlineOffer:Math.round(h),cashAtCompletion:Math.round(c),sellerFinance:Math.round(s),earnOut:Math.round(e),maximumPrice:v.maximumPrice,walkAwayPrice:v.walkAwayPrice};}
