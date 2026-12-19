// 圍棋神經網路的卷積核心（HWC 排列）。in: H*W*IC，w: k*k*IC*OC（tap, ic, oc），out: H*W*OC（會先清零）
typedef unsigned int u32;
__attribute__((export_name("conv")))
void conv(const float* restrict in, const float* restrict w, float* restrict out, int H, int W, int IC, int OC, int k) {
  int p = k / 2; int n = H * W * OC;
  for (int i = 0; i < n; i++) out[i] = 0.0f;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    float* o = out + (y * W + x) * OC;
    for (int dy = 0; dy < k; dy++) { int yy = y + dy - p; if (yy < 0 || yy >= H) continue;
      for (int dx = 0; dx < k; dx++) { int xx = x + dx - p; if (xx < 0 || xx >= W) continue;
        const float* ip = in + (yy * W + xx) * IC; const float* wp = w + (dy * k + dx) * IC * OC;
        for (int ic = 0; ic < IC; ic++) { float v = ip[ic]; if (v == 0.0f) continue;
          const float* ww = wp + ic * OC;
          for (int oc = 0; oc < OC; oc++) o[oc] += v * ww[oc]; } } } }
}
// out = relu(in*a+b)（每個通道一組 a,b）
__attribute__((export_name("bnrelu")))
void bnrelu(const float* restrict in, const float* restrict a, const float* restrict b, float* restrict out, int HW, int C) {
  for (int i = 0; i < HW; i++) for (int c = 0; c < C; c++) { float v = in[i * C + c] * a[c] + b[c]; out[i * C + c] = v > 0.0f ? v : 0.0f; }
}
void* memset(void* d, int c, unsigned long n) { unsigned char* p = (unsigned char*)d; while (n--) *p++ = (unsigned char)c; return d; }
