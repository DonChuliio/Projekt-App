export function validLoan(v){return [v.total,v.equity,v.interest,v.years].every(Number.isFinite)&&v.total>0&&v.equity>=0&&v.equity<v.total&&v.interest>=0&&v.years>0&&Math.round(v.years*12)>0;}
export function projectLoan(v){
 if(!validLoan(v))throw Error('Ungültige Berechnung.');
 const amount=v.total-v.equity,months=Math.round(v.years*12),r=v.interest/100/12;
 const payment=r===0?amount/months:amount*r*Math.pow(1+r,months)/(Math.pow(1+r,months)-1);
 const firstInterest=amount*r,totalPayment=payment*months;
 return {amount,payment,firstInterest,firstPrincipal:payment-firstInterest,totalPayment,totalInterest:totalPayment-amount};
}
