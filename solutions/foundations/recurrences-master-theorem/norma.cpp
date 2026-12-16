// VNOJ NORMA (COCI 2014/2015 Norma): sum over all subarrays of min * max * length, modulo 10^9.
// Divide and conquer: solve(l, r) adds the subarrays inside [l, mid] and [mid + 1, r] recursively and the
// subarrays crossing mid in O(r - l) with two monotone pointers and prefix sums: T(n) = 2T(n/2) + O(n).
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/foundations/recurrences-master-theorem/
#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

typedef long long ll;
const ll MOD = 1000000000;

int n;
vector<ll> a;
// For j in the right half: mn[j], mx[j] = min, max of a[mid+1..j]. Prefix sums from mid+1 to j (mod MOD):
// sMn = sum mn, sMnJ = sum mn * j, sMx = sum mx, sMxJ = sum mx * j, sMM = sum mn * mx, sMMJ = sum mn * mx * j.
vector<ll> sMn, sMnJ, sMx, sMxJ, sMM, sMMJ;
ll answer = 0;

ll md(ll x) { return ((x % MOD) + MOD) % MOD; }
// sum of v over j in [x, y] (x > y means empty); v is a prefix array starting at index base
ll range(const vector<ll> &v, int base, int x, int y) {
    if (x > y) return 0;
    return md(v[y] - (x > base ? v[x - 1] : 0));
}
// sum of (j - i + 1) over j in [x, y]
ll lengths(ll i, ll x, ll y) {
    if (x > y) return 0;
    ll cnt = y - x + 1;
    ll s = (x + y) * cnt / 2;  // sum of j, below 2.5 * 10^11 here
    return md(s + (1 - i) * cnt);
}

void solve(int l, int r) {
    if (l == r) {
        answer = (answer + a[l] * a[l]) % MOD;  // min = max = a[l], length 1
        return;
    }
    int mid = (l + r) / 2;
    solve(l, mid);
    solve(mid + 1, r);

    // Prefix data of the right half (values are at most 10^8, so every product below fits in 64 bits).
    ll curMn = a[mid + 1], curMx = a[mid + 1];
    for (int j = mid + 1; j <= r; ++j) {
        curMn = min(curMn, a[j]);
        curMx = max(curMx, a[j]);
        ll mm = curMn * curMx % MOD;
        auto push = [&](vector<ll> &v, ll value) { v[j] = ((j > mid + 1 ? v[j - 1] : 0) + value) % MOD; };
        push(sMn, curMn);
        push(sMnJ, curMn * j);
        push(sMx, curMx);
        push(sMxJ, curMx * j);
        push(sMM, mm);
        push(sMMJ, mm * j);
    }

    // Left end i goes from mid down to l; mnL, mxL = min, max of a[i..mid].
    // p1 = last j with min(a[mid+1..j]) >= mnL (the minimum of a[i..j] is mnL exactly for j <= p1),
    // p2 = last j with max(a[mid+1..j]) <= mxL (the maximum of a[i..j] is mxL exactly for j <= p2).
    // As i decreases, mnL falls and mxL rises, so both pointers only move right: O(r - l) in total.
    ll mnL = a[mid], mxL = a[mid];
    int p1 = mid, p2 = mid;
    for (int i = mid; i >= l; --i) {
        mnL = min(mnL, a[i]);
        mxL = max(mxL, a[i]);
        while (p1 < r && a[p1 + 1] >= mnL) ++p1;
        while (p2 < r && a[p2 + 1] <= mxL) ++p2;
        int lo = min(p1, p2), hi = max(p1, p2);
        ll add = 0;
        // j in [mid+1, lo]: both from the left part.
        add += mnL * mxL % MOD * lengths(i, mid + 1, lo) % MOD;
        // j in [lo+1, hi]: one from the left part, one from the right part.
        if (p1 < p2) {  // the minimum comes from the right, the maximum from the left
            ll s = (range(sMnJ, mid + 1, lo + 1, hi) + md(1 - i) * range(sMn, mid + 1, lo + 1, hi)) % MOD;
            add += mxL * s % MOD;
        } else if (p2 < p1) {  // the maximum comes from the right, the minimum from the left
            ll s = (range(sMxJ, mid + 1, lo + 1, hi) + md(1 - i) * range(sMx, mid + 1, lo + 1, hi)) % MOD;
            add += mnL * s % MOD;
        }
        // j in [hi+1, r]: both from the right part.
        add += (range(sMMJ, mid + 1, hi + 1, r) + md(1 - i) * range(sMM, mid + 1, hi + 1, r)) % MOD;
        answer = (answer + add) % MOD;
    }
}

int main() {
    if (scanf("%d", &n) != 1 || n <= 0) {
        printf("0\n");
        return 0;
    }
    a.resize(n);
    for (auto &x : a) scanf("%lld", &x);
    sMn.assign(n, 0), sMnJ.assign(n, 0), sMx.assign(n, 0), sMxJ.assign(n, 0), sMM.assign(n, 0), sMMJ.assign(n, 0);
    solve(0, n - 1);
    printf("%lld\n", answer);
    return 0;
}
