/** MSP Deal Watch CRM — Sprint 3 */
function analyseCyberDueDiligence_(i){const w={mfa:10,edr:10,xdr:5,siem:10,soc:10,backup:10,disasterRecovery:10,incidentResponse:10,cyberInsurance:5,iso27001:10,cyberEssentials:5,gdpr:5};let s=0;const m=[];Object.keys(w).forEach(k=>{if(i[k])s+=w[k];else m.push(k)});return{score:s,risk:riskBand_(s),missingControls:m};}
