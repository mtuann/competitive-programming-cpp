// Stress test: strassen against mat_mul on random square matrices (sizes 1..17 with cutoffs 1 and 2, up to 40
// with cutoffs 4 and 8, 257 and 400 with the real cutoff 256: odd sizes, padding), all entries MOD - 1, and the
// 2 x 2 example (the seven products of the topic page).
#define main template_demo_main
#include "strassen.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(777);
static Mat random_mat(int n, long long hi) {
    Mat a(n, vector<long long>(n));
    for (auto& r : a)
        for (auto& x : r) x = (long long)(rng() % (unsigned long long)(hi + 1));
    return a;
}

int main() {
    STRASSEN_CUTOFF = 1;
    assert((strassen({{1, 2}, {3, 4}}, {{5, 6}, {7, 8}}) == Mat{{19, 22}, {43, 50}}));
    for (int cutoff : {1, 2, 4, 8, 256}) {
        STRASSEN_CUTOFF = cutoff;
        vector<int> sizes;
        if (cutoff <= 2) for (int n = 1; n <= 17; ++n) sizes.push_back(n);
        else if (cutoff <= 8) sizes = {1, 3, 5, 9, 16, 17, 23, 31, 40};
        else sizes = {1, 256, 257, 400};
        for (int n : sizes) {
            for (int rep = 0; rep < 3; ++rep) {
                Mat A = random_mat(n, rep == 0 ? 9 : MOD - 1), B = random_mat(n, rep == 0 ? 9 : MOD - 1);
                assert(strassen(A, B) == mat_mul(A, B));
            }
            Mat F(n, vector<long long>(n, MOD - 1));
            assert(strassen(F, F) == mat_mul(F, F));
        }
    }
    cout << "strassen: all tests passed\n";
    return 0;
}
