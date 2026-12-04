// Problem: Bracket Sequence (BAPC 2019 preliminaries)
// Judge: Kattis
// Source URL: https://open.kattis.com/problems/bracketsequence
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/foundations/expression-parsing/bracketsequence/
// The operator is implied by the depth: outside all parentheses the numbers are added, one level inside
// they are multiplied, two levels inside added again, and so on. Evaluate with an explicit stack of open
// groups (no recursion: the input can be nested 149999 deep). Each group keeps its running value modulo
// 1e9+7; ')' closes the top group and feeds its value into the group below it.
// O(n) time, O(depth) memory.
#include <cstdio>
#include <vector>

using namespace std;

const long long MOD = 1'000'000'007;

int main() {
    int n;
    if (scanf("%d", &n) != 1) return 0;
    vector<long long> acc = {0};  // acc[d] = value so far of the open group at depth d; depth 0 adds
    char tok[16];
    for (int i = 0; i < n; ++i) {
        scanf("%15s", tok);
        long long x;
        if (tok[0] == '(') {
            acc.push_back(acc.size() % 2 == 1 ? 1 : 0);  // odd depth multiplies (start 1), even adds (start 0)
            continue;
        } else if (tok[0] == ')') {
            x = acc.back();  // the closed group's value, an operand of the group below
            acc.pop_back();
        } else {
            sscanf(tok, "%lld", &x);
        }
        long long &a = acc.back();
        a = (acc.size() % 2 == 1) ? (a + x) % MOD : a * x % MOD;  // depth = acc.size() - 1
    }
    printf("%lld\n", acc[0]);
    return 0;
}
