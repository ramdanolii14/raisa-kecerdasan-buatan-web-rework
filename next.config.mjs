export default {
  outputFileTracingIncludes:{'/*':['./engine/sima.py','./engine/model_ai.py','./engine/model_sima.pkl']},
  poweredByHeader:false,
  devIndicators:false,
  experimental:{serverActions:{bodySizeLimit:'6mb'}},
  async headers(){
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"}
    ]}]
  }
}
