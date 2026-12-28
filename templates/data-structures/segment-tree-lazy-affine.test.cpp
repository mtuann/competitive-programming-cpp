// Stress test: LazyAffineSegTree (1-based, inclusive) vs a plain array: exact assign / add / small multiply, and
// arbitrary x -> b*x + c modulo 998244353; plus "assign 0", the order of two tags, n = 1 and a large n.
#define main template_demo_main
#include "segment-tree-lazy-affine.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    {
        LazyAffineSegTree<0> one(1);
        one.build({0, 7});
        one.range_affine(1, 1, 0, 5);
        one.range_affine(1, 1, 3, 1);
        assert(one.range_sum(1, 1) == 16);
    }
    {  // "assign 0" must reach the children: a push that tests only the c part loses it
        LazyAffineSegTree<0> st(4);
        st.build({0, 1, 2, 3, 4});
        st.range_affine(1, 4, 0, 0);
        assert(st.range_sum(1, 2) == 0 && st.range_sum(3, 3) == 0);
    }
    {  // order of two tags on one node: first x -> 2x + 1, then x -> 3x + 4 gives 6x + 7 (the wrong order gives 6x + 9)
        LazyAffineSegTree<0> st(2);
        st.build({0, 10, 20});
        st.range_affine(1, 2, 2, 1);
        st.range_affine(1, 2, 3, 4);
        assert(st.lazy_b[1] == 6 && st.lazy_c[1] == 7);
        assert(st.range_sum(1, 1) == 67 && st.range_sum(2, 2) == 127);
        st.build({0, 1, 1});  // build clears the tags
        assert(st.range_sum(1, 2) == 2 && st.range_sum(1, 1) == 1);
    }
    mt19937 rng(20261227);
    for (int round = 0; round < 400; ++round) {  // exact: assign, add, and few enough multiplications to stay small
        int n = 1 + rng() % 40, multiplications = 8;
        auto val = [&]() { return (long long)(rng() % 2000001) - 1000000; };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        LazyAffineSegTree<0> st(n);
        st.build(a);
        for (int op = 0; op < 80; ++op) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            int type = rng() % 5;
            if (type <= 2) {
                long long b = type, c = rng() % 3 ? val() : 0;
                if (type == 2) b = multiplications-- > 0 ? (long long)(rng() % 7) - 3 : 1;
                for (int i = l; i <= r; ++i) a[i] = b * a[i] + c;
                st.range_affine(l, r, b, c);
            } else {
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i];
                assert(st.range_sum(l, r) == s);
            }
        }
    }
    const long long P = 998244353;
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        auto val = [&]() { return rng() % 4 == 0 ? (long long)(rng() % 2) : P - 1 - (long long)(rng() % (rng() % 2 ? 3 : P)); };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        LazyAffineSegTree<P> st(n);
        st.build(a);
        for (int op = 0; op < 80; ++op) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            if (rng() % 2) {
                long long b = val(), c = val();
                for (int i = l; i <= r; ++i) a[i] = (b * a[i] + c) % P;
                st.range_affine(l, r, b, c);
            } else {
                long long s = 0;
                for (int i = l; i <= r; ++i) s = (s + a[i]) % P;
                assert(st.range_sum(l, r) == s);
            }
        }
    }
    {  // the limits of Library Checker's Range Affine Range Sum: n = q = 500 000, largest values
        int n = 500000;
        LazyAffineSegTree<P> st(n);
        st.build(vector<long long>(n + 1, P - 1));
        st.range_affine(1, n, P - 1, P - 1);  // (-1)(-1) - 1 = 0
        assert(st.range_sum(1, n) == 0);
        for (int i = 0; i < 100000; ++i) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            st.range_affine(l, r, P - 1, P - 1);
        }
        st.range_affine(1, n, 0, 2);
        assert(st.range_sum(1, n) == 2LL * n && st.range_sum(17, 400000) == 2LL * (400000 - 16));
    }
    cout << "segment-tree-lazy-affine: ok\n";
    return 0;
}
