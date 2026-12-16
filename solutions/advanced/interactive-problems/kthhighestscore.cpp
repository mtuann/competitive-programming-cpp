// Problem: K-th Highest Score
// Judge: CSES 3305
// Source URL: https://cses.fi/problemset/task/3305
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/advanced/interactive-problems/kthhighestscore/
// Interactive: n Finnish and n Swedish scores, all distinct (1 <= n <= 10^5, 1 <= k <= 2n); "F i" / "S i"
// gets the i-th highest score of that country; at most 100 such queries, then "! s" with the k-th highest
// score overall.
// Idea: the k highest scores are the top i of Finland and the top k - i of Sweden for one i. Call i
// feasible when F_i > S_{k-i+1} (true by default when i = 0 or k - i + 1 > n). Feasibility holds on a prefix
// of [lo, hi] = [max(0, k - n), min(k, n)], so binary search the largest feasible i: two queries per step,
// at most 17 steps. The answer is min(F_i, S_{k-i}) over the parts that exist. At most 36 queries.

#include <iostream>
#include <map>

using namespace std;

map<pair<char, int>, long long> cache;  // a value is asked once even if two steps need it

// Ask "<c> i" (c = 'F' or 'S'), flush, and return the i-th highest score of that country.
long long ask(char c, int i) {
    auto key = make_pair(c, i);
    auto it = cache.find(key);
    if (it != cache.end()) return it->second;
    cout << c << ' ' << i << endl;  // endl = '\n' + flush
    long long s;
    cin >> s;
    return cache[key] = s;
}

int main() {
    int n, k;
    cin >> n >> k;
    // feasible(i): the top i of F and the top k - i of S are the k highest overall, as far as the F side
    // goes: F_i beats every Swedish score left out, that is F_i > S_{k-i+1}.
    auto feasible = [&](int i) { return i == 0 || k - i + 1 > n || ask('F', i) > ask('S', k - i + 1); };
    int lo = max(0, k - n), hi = min(k, n);  // feasible(lo) holds without a query
    // Largest feasible i in [lo, hi]: l is feasible, r is not (r = hi + 1 is virtual).
    int l = lo, r = hi + 1;
    while (r - l > 1) {
        int mid = l + (r - l) / 2;  // lo < mid <= hi, so 1 <= mid and 1 <= k - mid + 1 <= n
        if (feasible(mid)) l = mid;
        else r = mid;
    }
    int i = l;
    long long ans = -1;
    if (i >= 1) ans = ask('F', i);
    if (k - i >= 1) {
        long long s = ask('S', k - i);
        ans = ans == -1 ? s : min(ans, s);
    }
    cout << "! " << ans << endl;
    return 0;
}
