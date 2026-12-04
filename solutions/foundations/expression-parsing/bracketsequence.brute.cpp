// Brute force for Kattis Bracket Sequence: recursive descent straight from the definition.
//   group(depth) := item* ; an item is a number or '(' group(depth + 1) ')'
// A group at even depth is the sum of its items, at odd depth their product (mod 1e9+7).
// Recursion depth = nesting depth, fine for the small inputs it is used on.
#include <cstdio>
#include <string>
#include <vector>

using namespace std;

const long long MOD = 1'000'000'007;
vector<string> t;
size_t p = 0;

long long group(int depth) {
    long long v = depth % 2 == 0 ? 0 : 1;
    while (p < t.size() && t[p] != ")") {
        long long x;
        if (t[p] == "(") {
            ++p;
            x = group(depth + 1);
            ++p;  // ')'
        } else {
            x = stoll(t[p++]);
        }
        v = depth % 2 == 0 ? (v + x) % MOD : v * x % MOD;
    }
    return v;
}

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    char buf[32];
    for (int i = 0; i < n; ++i) scanf("%31s", buf), t.push_back(buf);
    printf("%lld\n", group(0));
    return 0;
}
