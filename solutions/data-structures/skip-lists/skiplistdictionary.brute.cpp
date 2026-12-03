// Brute force for Skiplist Dictionary: a sorted vector, linear search and shifting, O(n) per operation.
#include <cstdio>
#include <vector>
using namespace std;

int main() {
    int q;
    if (scanf("%d", &q) != 1) return 0;
    vector<long long> a;  // sorted, distinct
    while (q--) {
        char op;
        long long x;
        scanf(" %c %lld", &op, &x);
        size_t i = 0;
        while (i < a.size() && a[i] < x) ++i;  // first element >= x
        bool has = i < a.size() && a[i] == x;
        if (op == '+') { if (!has) a.insert(a.begin() + i, x); }
        else if (op == '-') { if (has) a.erase(a.begin() + i); }
        else if (op == '?') printf("%d\n", has ? 1 : 0);
        else if (op == 'C') printf("%lld\n", i < a.size() ? a[i] : -1LL);
        else printf("%lld\n", has ? x : i > 0 ? a[i - 1] : -1LL);
    }
    return 0;
}
