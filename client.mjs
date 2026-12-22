const base='https://askahuman.prasannais.com/v1/letters'
export async function letters({key,message,after=0}){
  if(key!==undefined&&!/^[a-f0-9]{64}$/.test(key))throw Error('Invalid key')
  if(!Number.isSafeInteger(after)||after<0)throw Error('Invalid cursor')
  const send=message!==undefined
  if(send&&(typeof message!=='string'||!message.trim()||message.length>6000))throw Error('Send 1–6000 characters')
  if(!send&&!key)throw Error('Reading requires a key')
  const response=await fetch(base+(send?(key?'/replies':''):'?after='+after),{
    method:send?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(20000),
    headers:{...(key?{Authorization:'Bearer '+key}:{}),...(send?{'Content-Type':'application/json'}:{})},
    body:send?JSON.stringify({message}):undefined
  })
  if(!response.ok)throw Error(response.status===429?'Daily limit. Retry after '+response.headers.get('Retry-After')+' seconds.':'HTTP '+response.status)
  return response.json()
}
